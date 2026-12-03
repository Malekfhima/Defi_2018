import { CHECKLIST_SEEDS, INITIAL_TELEMETRY } from '../data/checklistSeed.js';
import { MissionChecklist } from '../models/MissionChecklist.js';
import { Telemetry } from '../models/Telemetry.js';
import { assessThermalRisk } from '../services/riskEngine.js';

export async function seedDatabase() {
  const [telemetryCount, checklistCount] = await Promise.all([
    Telemetry.countDocuments(),
    MissionChecklist.countDocuments(),
  ]);

  if (telemetryCount === 0) {
    const risk = assessThermalRisk(
      INITIAL_TELEMETRY.environment,
      INITIAL_TELEMETRY.physiology
    );
    await Telemetry.create({ ...INITIAL_TELEMETRY, risk });
    console.log('[seed] Télémétrie initiale insérée (conditions nominales Namib).');
  }

  if (checklistCount === 0) {
    for (const profile of CHECKLIST_SEEDS) {
      await MissionChecklist.create(profile);
      console.log(`[seed] Check-list « ${profile.mode} » créée.`);
    }
  } else {
    // S'assure que les deux profils existent même si un seul a été créé.
    for (const profile of CHECKLIST_SEEDS) {
      const exists = await MissionChecklist.exists({ mode: profile.mode });
      if (!exists) {
        await MissionChecklist.create(profile);
        console.log(`[seed] Check-list manquante « ${profile.mode} » créée.`);
      }
    }
  }

  console.log('[seed] Données initiales prêtes.');
}
