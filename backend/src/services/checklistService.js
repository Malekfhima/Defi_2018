import { CHECKLIST_MODES } from '../models/MissionChecklist.js';

export function isChecklistMode(mode) {
  return CHECKLIST_MODES.includes(mode);
}

function evaluateItem(item) {
  const issues = [];

  if (!item.present) {
    issues.push('absent du paquetage');
  } else if (!item.operational) {
    issues.push('non opérationnel');
  }

  if (item.requiredQuantity > 0 && item.quantity < item.requiredQuantity) {
    issues.push(
      `quantité insuffisante : ${item.quantity}${item.unit} / ${item.requiredQuantity}${item.unit}`
    );
  }

  if (
    typeof item.minBatteryPct === 'number' &&
    (typeof item.batteryPct !== 'number' || item.batteryPct < item.minBatteryPct)
  ) {
    issues.push(
      `batterie ${item.batteryPct ?? 0}% < ${item.minBatteryPct}% requis`
    );
  }

  return {
    key: item.key,
    status: issues.length > 0 ? 'blocked' : 'ok',
    issues,
  };
}

/**
 * Valide la conformité d'un paquetage de sortie.
 * Une sortie est READY uniquement si tous les items sont présents, opérationnels,
 * en quantité suffisante et avec une charge/autonomie au-dessus du seuil du profil.
 */
export function evaluateChecklist(checklist) {
  const plain = checklist.toObject ? checklist.toObject() : checklist;
  const itemStatuses = plain.items.map(evaluateItem);
  const blockers = [];

  for (const item of plain.items) {
    const evaluation = itemStatuses.find((status) => status.key === item.key);
    if (!evaluation || evaluation.status === 'ok') continue;
    blockers.push(`${item.title} : ${evaluation.issues.join(' • ')}`);
  }

  const water = plain.items.find((item) => item.key === 'water');
  const waterLiters = water ? water.quantity : 0;

  if (waterLiters < plain.requiredWaterLiters) {
    const alreadyListed = blockers.some((blocker) => blocker.startsWith("Réserve d'eau"));
    if (!alreadyListed) {
      blockers.push(
        `Réserve d'eau globale insuffisante : ${waterLiters} L / ${plain.requiredWaterLiters} L requis`
      );
    }
  }

  const itemCount = plain.items.length;
  const readyCount = itemStatuses.filter((status) => status.status === 'ok').length;

  return {
    status: blockers.length === 0 ? 'READY' : 'BLOCKED',
    blockers,
    itemCount,
    readyCount,
    waterLiters,
    requiredWaterLiters: plain.requiredWaterLiters,
    itemStatuses,
    checkedAt: new Date().toISOString(),
  };
}

export function serializeChecklist(checklist) {
  const plain = checklist.toObject ? checklist.toObject() : checklist;
  return {
    ...plain,
    compliance: evaluateChecklist(plain),
  };
}
