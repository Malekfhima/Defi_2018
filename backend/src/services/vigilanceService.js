import { env } from '../config/env.js';
import { Alert } from '../models/Alert.js';
import { StarCommandFrame } from '../models/StarCommandFrame.js';
import { createFrame, escalateAlert, transmitFrame } from './starCommandService.js';

let pending = null;

export function getVigilanceState() {
  if (!pending) {
    return { pending: false, startedAt: null, deadline: null, frameId: null };
  }
  return {
    pending: true,
    startedAt: pending.startedAt,
    deadline: pending.deadline,
    frameId: pending.frameId,
    timeoutMs: env.vigilanceTimeoutMs,
  };
}

async function escalateVigilance(io, expectedFrameId) {
  if (!pending || pending.frameId !== expectedFrameId) return null;

  const { frameDocId } = pending;
  pending = null;

  const checkFrame = await StarCommandFrame.findById(frameDocId);
  if (checkFrame) {
    checkFrame.vigilance.status = 'escalated';
    await checkFrame.save();
    if (io) io.emit('starcommand:frame', checkFrame.toObject());
  }

  const alert = await Alert.create({
    type: 'vigilance_drop',
    severity: 'critical',
    message: 'Absence de réponse à la vérification de vigilance',
    recommendedAction:
      'Escalade SOS vers Star Command — localiser l’explorateur, envoyer QrX16 et préparer l’évacuation hélisurface.',
    source: 'system',
    metadata: { frameId: checkFrame?.frameId ?? null, timeoutMs: env.vigilanceTimeoutMs },
  });

  if (io) io.emit('alert:triggered', alert.toObject());

  await escalateAlert(alert, io, { type: 'sos' });

  return { alert, frame: checkFrame };
}

export async function startVigilanceCheck(io, { source = 'operator', score = null } = {}) {
  if (pending) {
    return { alreadyPending: true, ...getVigilanceState() };
  }

  const deadline = new Date(Date.now() + env.vigilanceTimeoutMs);

  const frame = await createFrame({
    io,
    type: 'vigilance_check',
    priority: 'urgent',
    payload: { source, requestedAt: new Date().toISOString(), timeoutMs: env.vigilanceTimeoutMs },
    vigilance: {
      status: 'pending_confirmation',
      score,
      responseDeadlineAt: deadline,
    },
  });

  const timer = setTimeout(() => {
    escalateVigilance(io, frame.frameId).catch((error) => {
      console.error(`[vigilance] Échec de l’escalade : ${error.message}`);
    });
  }, env.vigilanceTimeoutMs);
  timer.unref?.();

  pending = {
    timer,
    startedAt: new Date(),
    deadline,
    frameId: frame.frameId,
    frameDocId: frame._id,
  };

  void transmitFrame(frame, io).catch((error) => {
    console.error(`[vigilance] Échec de transmission : ${error.message}`);
  });

  return { alreadyPending: false, frame, deadline, timeoutMs: env.vigilanceTimeoutMs };
}

export async function confirmVigilance(
  io,
  { score = 88, operator = 'Explorateur Solvia' } = {}
) {
  if (!pending) {
    return { confirmed: false, reason: 'Aucun cycle de vigilance en attente.' };
  }

  clearTimeout(pending.timer);
  const { frameDocId } = pending;
  pending = null;

  const frame = await StarCommandFrame.findById(frameDocId);
  if (frame) {
    frame.vigilance.status = 'ok';
    frame.vigilance.score = score;
    frame.vigilance.confirmedAt = new Date();
    frame.ack = {
      received: true,
      receivedAt: new Date(),
      operator,
      message: 'Confirmation de conscience reçue — explorateur valide.',
    };
    if (frame.link.status !== 'delivered') frame.link.status = 'delivered';
    await frame.save();
    if (io) io.emit('starcommand:frame', frame.toObject());
  }

  const activeAlerts = await Alert.find({
    type: 'vigilance_drop',
    status: { $in: ['active', 'acknowledged'] },
  });

  const clearedAt = new Date();
  await Alert.updateMany(
    { _id: { $in: activeAlerts.map((alert) => alert._id) } },
    { $set: { status: 'cleared', clearedAt } }
  );

  if (io) {
    for (const alert of activeAlerts) {
      alert.status = 'cleared';
      alert.clearedAt = clearedAt;
      io.emit('alert:updated', alert.toObject());
    }
  }

  return { confirmed: true, frame, clearedAlerts: activeAlerts.length };
}

/** Réinitialise l'état mémoire (utilisé par les scénarios et l'arrêt du serveur). */
export function resetVigilanceState() {
  if (pending) clearTimeout(pending.timer);
  pending = null;
}
