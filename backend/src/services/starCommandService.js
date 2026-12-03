import { env } from '../config/env.js';
import { Alert } from '../models/Alert.js';
import { StarCommandFrame } from '../models/StarCommandFrame.js';
import { Telemetry } from '../models/Telemetry.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function randomBetween(min, max) {
  return Math.round(min + Math.random() * Math.max(0, max - min));
}

function randomLatency() {
  const min = Math.min(env.satelliteMinLatencyMs, env.satelliteMaxLatencyMs);
  const max = Math.max(env.satelliteMinLatencyMs, env.satelliteMaxLatencyMs);
  return randomBetween(min, max);
}

function emit(io, event, payload) {
  if (io) io.emit(event, payload);
}

/**
 * Instantané compact destiné au QG Star Command.
 */
export async function buildTelemetryPayload() {
  const [telemetry, alerts] = await Promise.all([
    Telemetry.findOne().sort({ recordedAt: -1 }).lean(),
    Alert.find({ status: 'active' }).sort({ createdAt: -1 }).limit(10).lean(),
  ]);

  return {
    mission: 'Solvia',
    explorer: 'Explorateur Solvia',
    gps: telemetry
      ? {
          lat: telemetry.position?.lat,
          lng: telemetry.position?.lng,
          headingDeg: telemetry.position?.headingDeg,
          distanceToBaseKm: telemetry.position?.distanceToBaseKm,
          distanceToHelipadKm: telemetry.position?.distanceToHelipadKm,
        }
      : null,
    vitals: telemetry
      ? {
          heartRateBpm: telemetry.physiology?.heartRateBpm,
          hydrationPct: telemetry.physiology?.hydrationPct,
          coreTempC: telemetry.physiology?.coreTempC,
          vigilanceScore: telemetry.physiology?.vigilanceScore,
        }
      : null,
    environment: telemetry?.environment ?? null,
    robots: telemetry?.robots ?? null,
    thermalRisk: telemetry?.risk ?? null,
    activeAlerts: alerts.map((alert) => ({
      id: alert._id,
      type: alert.type,
      severity: alert.severity,
      message: alert.message,
      createdAt: alert.createdAt,
    })),
    telemetryRecordedAt: telemetry?.recordedAt ?? null,
    transmittedAt: new Date().toISOString(),
  };
}

export async function createFrame({
  io,
  type,
  priority = 'routine',
  payload = {},
  vigilance,
  alertId = null,
}) {
  const frame = await StarCommandFrame.create({
    type,
    priority,
    payload,
    alertId,
    vigilance: vigilance ?? undefined,
    link: { status: 'queued' },
  });

  emit(io, 'starcommand:frame', frame.toObject());
  return frame;
}

/**
 * Simule la liaison satellite : latence variable, premier échec possible,
 * remise en file puis nouvel essai. Chaque changement d'état est diffusé.
 */
export async function transmitFrame(frame, io) {
  const latency = randomLatency();

  frame.link.status = 'transmitting';
  frame.link.attempts += 1;
  frame.link.lastAttemptAt = new Date();
  frame.link.nextAttemptAt = null;
  await frame.save();
  emit(io, 'starcommand:frame', frame.toObject());

  await sleep(latency);

  const shouldFail = frame.link.attempts === 1 && Math.random() < env.satelliteFailureRate;

  if (shouldFail) {
    frame.link.status = 'queued';
    frame.link.nextAttemptAt = new Date(Date.now() + 3000);
    await frame.save();
    emit(io, 'starcommand:frame', frame.toObject());

    await sleep(3000);

    frame.link.status = 'transmitting';
    frame.link.attempts += 1;
    frame.link.lastAttemptAt = new Date();
    frame.link.nextAttemptAt = null;
    await frame.save();
    emit(io, 'starcommand:frame', frame.toObject());
    await sleep(latency);
  }

  frame.link.status = 'delivered';
  frame.link.latencyMs = latency;
  frame.link.attempts = Math.max(1, frame.link.attempts);
  frame.ack = {
    received: true,
    receivedAt: new Date(),
    operator: 'QG Star Command',
    message:
      frame.priority === 'critical'
        ? 'Trame critique reçue — cellule de crise activée.'
        : 'Trame reçue et archivée.',
  };
  await frame.save();
  emit(io, 'starcommand:frame', frame.toObject());
  return frame;
}

export async function sendTelemetryReport({
  io,
  type = 'telemetry_report',
  priority = 'routine',
  note = '',
}) {
  const payload = await buildTelemetryPayload();
  if (note) payload.note = note;

  const frame = await createFrame({ io, type, priority, payload });
  void transmitFrame(frame, io).catch((error) => {
    console.error(`[star-command] Échec de transmission ${frame.frameId} : ${error.message}`);
  });
  return frame;
}

export async function escalateAlert(alert, io, { type = 'alert_escalation' } = {}) {
  const payload = await buildTelemetryPayload();
  payload.escalatedAlert = {
    id: alert._id,
    type: alert.type,
    severity: alert.severity,
    message: alert.message,
    recommendedAction: alert.recommendedAction,
  };

  const frame = await createFrame({
    io,
    type,
    priority: 'critical',
    payload,
    alertId: alert._id,
  });

  alert.escalatedToStarCommand = true;
  alert.starCommandFrameId = frame._id;
  await alert.save();
  emit(io, 'alert:updated', alert.toObject());

  void transmitFrame(frame, io).catch((error) => {
    console.error(`[star-command] Échec d’escalade ${frame.frameId} : ${error.message}`);
  });

  return frame;
}
