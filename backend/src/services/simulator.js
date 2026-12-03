import { env } from '../config/env.js';
import { Alert } from '../models/Alert.js';
import { Telemetry } from '../models/Telemetry.js';
import { assessThermalRisk } from './riskEngine.js';
import { escalateAlert, sendTelemetryReport } from './starCommandService.js';
import { getVigilanceState, startVigilanceCheck } from './vigilanceService.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const round = (value, digits = 1) => Number(value.toFixed(digits));
const jitter = (amplitude) => (Math.random() * 2 - 1) * amplitude;

function approach(current, target, step) {
  if (current < target) return Math.min(target, current + step);
  if (current > target) return Math.max(target, current - step);
  return current;
}

const NOMINAL = {
  environment: {
    soilTempC: 51,
    airTempC: 38,
    humidityPct: 12,
    windKmh: 18,
    windDirection: 'SO',
  },
  position: {
    lat: -24.636,
    lng: 15.312,
    headingDeg: 42,
    distanceToBaseKm: 1.4,
    distanceToHelipadKm: 3.8,
    sector: 'Nord',
  },
  robots: {
    qrX16: {
      status: 'active',
      batteryPct: 84,
      mode: 'asservissement',
      payloadKg: 68,
      perimeterM: 0,
      distanceToHelipadKm: 0,
      note: 'Asservissement actif',
    },
    ch2019: {
      status: 'active',
      batteryPct: 62,
      mode: 'perimetre',
      payloadKg: 0,
      perimeterM: 25,
      distanceToHelipadKm: 0,
      note: 'Périmètre actif • 25 m',
    },
  },
  physiology: {
    heartRateBpm: 114,
    cadenceKmh: 4.1,
    hydrationPct: 76,
    coreTempC: 37.1,
    vigilanceScore: 88,
  },
};

const HEATWAVE = {
  environment: {
    soilTempC: 70,
    airTempC: 47,
    humidityPct: 8,
    windKmh: 35,
    windDirection: 'SO',
  },
  physiology: {
    heartRateBpm: 128,
    cadenceKmh: 2.4,
    hydrationPct: 64,
    coreTempC: 39.2,
    vigilanceScore: 74,
  },
};

const state = {
  running: false,
  scenario: 'nominal',
  ticks: 0,
  intervalMs: env.simulatorIntervalMs,
  timer: null,
  environment: { ...NOMINAL.environment },
  position: { ...NOMINAL.position },
  robots: {
    qrX16: { ...NOMINAL.robots.qrX16 },
    ch2019: { ...NOMINAL.robots.ch2019 },
  },
  physiology: { ...NOMINAL.physiology },
  lastTelemetry: null,
};

let ioRef = null;

function buildForecast() {
  const now = Date.now();
  return [2, 4].map((offsetHours) => ({
    at: new Date(now + offsetHours * 3600 * 1000),
    airTempC: round(
      clamp(
        state.environment.airTempC + (state.scenario === 'heatstroke' ? 1.5 : 2) - offsetHours * 0.8,
        20,
        55
      ),
      0
    ),
    note: offsetHours === 2 ? 'Pic thermique simulé' : 'Fenêtre de sortie',
  }));
}

function updateRobots() {
  const mule = state.robots.qrX16;
  const moving = mule.status === 'moving';
  mule.batteryPct = round(clamp(mule.batteryPct - (moving ? 0.35 : 0.06) + jitter(0.02), 0, 100));
  mule.distanceToHelipadKm = round(
    clamp(moving ? mule.distanceToHelipadKm - 0.25 : mule.distanceToHelipadKm, 0, 10),
    2
  );

  if (moving) {
    mule.note = `Transit auto • Hélisurface (${mule.distanceToHelipadKm} km)`;
    if (mule.distanceToHelipadKm <= 0) {
      mule.status = 'standby';
      mule.mode = 'stationnement';
      mule.note = 'Arrivé à l’hélisurface — en attente';
    }
  }

  const sentinel = state.robots.ch2019;
  sentinel.batteryPct = round(clamp(sentinel.batteryPct - 0.03 + jitter(0.01), 0, 100));
  sentinel.lastScanAt = new Date();
  if (sentinel.status === 'warning') {
    sentinel.note = 'Menace faune confirmée • périmètre 25 m';
  }
}

function buildSample() {
  const target = state.scenario === 'heatstroke' ? HEATWAVE : NOMINAL;
  const env = state.environment;
  const phys = state.physiology;

  env.soilTempC = round(clamp(approach(env.soilTempC, target.environment.soilTempC, 0.9) + jitter(0.2), 20, 80));
  env.airTempC = round(clamp(approach(env.airTempC, target.environment.airTempC, 0.5) + jitter(0.15), 15, 55));
  env.humidityPct = round(
    clamp(approach(env.humidityPct, target.environment.humidityPct, 0.4) + jitter(0.15), 3, 60),
    0
  );
  env.windKmh = round(clamp(approach(env.windKmh, target.environment.windKmh, 0.8) + jitter(0.6), 0, 60), 0);

  phys.heartRateBpm = round(clamp(approach(phys.heartRateBpm, target.physiology.heartRateBpm, 2) + jitter(2), 55, 190), 0);
  phys.cadenceKmh = round(clamp(approach(phys.cadenceKmh, target.physiology.cadenceKmh, 0.15) + jitter(0.08), 0, 8));
  phys.hydrationPct = round(clamp(approach(phys.hydrationPct, target.physiology.hydrationPct, 0.25) + jitter(0.05), 30, 100), 0);
  phys.coreTempC = round(clamp(approach(phys.coreTempC, target.physiology.coreTempC, 0.04) + jitter(0.02), 35, 42));
  phys.vigilanceScore = round(clamp(approach(phys.vigilanceScore, target.physiology.vigilanceScore, 1) + jitter(0.6), 0, 100), 0);

  state.position.headingDeg = round((state.position.headingDeg + jitter(2) + 360) % 360, 0);
  state.position.distanceToBaseKm = round(
    clamp(approach(state.position.distanceToBaseKm, 1.4, 0.01) + jitter(0.02), 0.3, 3.5),
    2
  );
  state.position.distanceToHelipadKm = round(
    clamp(approach(state.position.distanceToHelipadKm, 3.8, 0.01) + jitter(0.03), 2, 6),
    2
  );
  state.position.lat = round(state.position.lat + jitter(0.00005), 6);
  state.position.lng = round(state.position.lng + jitter(0.00005), 6);

  if (state.position.headingDeg >= 315 || state.position.headingDeg < 45) state.position.sector = 'Nord';
  else if (state.position.headingDeg < 135) state.position.sector = 'Est';
  else if (state.position.headingDeg < 225) state.position.sector = 'Sud';
  else state.position.sector = 'Ouest';

  updateRobots();

  const sample = {
    recordedAt: new Date(),
    source: 'simulator',
    environment: {
      soilTempC: env.soilTempC,
      airTempC: env.airTempC,
      humidityPct: env.humidityPct,
      windKmh: env.windKmh,
      windDirection: env.windDirection,
      forecast: buildForecast(),
    },
    position: { ...state.position },
    robots: {
      qrX16: { ...state.robots.qrX16 },
      ch2019: { ...state.robots.ch2019 },
    },
    physiology: { ...state.physiology },
  };

  sample.risk = assessThermalRisk(sample.environment, sample.physiology);
  return sample;
}

async function evaluateThermalAlert(telemetry, io) {
  if (!telemetry.risk?.heatstrokeRisk) return null;

  const existing = await Alert.findOne({
    type: 'heatstroke',
    status: { $in: ['active', 'acknowledged'] },
  });
  if (existing) return existing;

  const alert = await Alert.create({
    type: 'heatstroke',
    severity: 'critical',
    message: `Coup de chaleur imminent : air +${telemetry.environment.airTempC}°C / hygro ${telemetry.environment.humidityPct}%`,
    recommendedAction: 'REPORTER LE DÉPART — abri thermique, hydratation immédiate, rappel QrX16.',
    source: 'simulator',
    metadata: { telemetryId: telemetry._id, risk: telemetry.risk },
  });

  if (io) io.emit('alert:triggered', alert.toObject());
  await escalateAlert(alert, io, { type: 'alert_escalation' });
  await recallRobot({ io, trigger: 'automatic', reason: 'Risque de coup de chaleur extrême' });
  return alert;
}

async function evaluateEquipmentAlerts(telemetry, io) {
  const created = [];
  const robots = telemetry.robots ?? {};

  for (const [key, label] of [
    ['qrX16', 'QrX16 (mule 4x4)'],
    ['ch2019', 'CH2019 (sentinelle)'],
  ]) {
    const battery = robots[key]?.batteryPct;
    if (typeof battery !== 'number' || battery >= 20) continue;

    const existing = await Alert.findOne({
      type: 'equipment_warning',
      status: { $in: ['active', 'acknowledged'] },
      'metadata.robot': key,
    });
    if (existing) continue;

    const alert = await Alert.create({
      type: 'equipment_warning',
      severity: 'warning',
      message: `${label} : batterie critique (${battery}%)`,
      recommendedAction:
        key === 'qrX16'
          ? 'Rappeler QrX16 au camp pour recharge solaire avant la prochaine sortie.'
          : 'Réduire le périmètre de surveillance et recharger CH2019.',
      source: 'simulator',
      metadata: { robot: key, batteryPct: battery },
    });

    if (io) io.emit('alert:triggered', alert.toObject());
    created.push(alert);
  }

  return created;
}

export async function tick(io = ioRef) {
  const sample = buildSample();
  const telemetry = await Telemetry.create(sample);
  state.lastTelemetry = telemetry;
  state.ticks += 1;

  if (io) io.emit('telemetry:update', telemetry.toPublicJSON());

  await evaluateThermalAlert(telemetry, io);
  await evaluateEquipmentAlerts(telemetry, io);

  if (state.ticks % 6 === 0) {
    await sendTelemetryReport({ io, type: 'telemetry_report', priority: 'routine' }).catch((error) => {
      console.error(`[simulator] Rapport Star Command échoué : ${error.message}`);
    });
  }

  return telemetry;
}

function scheduleLoop() {
  clearTimeout(state.timer);
  if (!state.running) return;

  state.timer = setTimeout(async () => {
    try {
      await tick(ioRef);
    } catch (error) {
      console.error(`[simulator] Tick échoué : ${error.message}`);
    }
    if (state.running) scheduleLoop();
  }, state.intervalMs);
  state.timer.unref?.();
}

async function hydrateFromDb() {
  const latest = await Telemetry.findOne().sort({ recordedAt: -1 });
  if (!latest) return;

  const plain = latest.toObject();
  state.environment = {
    ...state.environment,
    ...plain.environment,
    forecast: undefined,
  };
  delete state.environment.forecast;
  state.position = { ...state.position, ...plain.position };
  state.physiology = { ...state.physiology, ...plain.physiology };
  state.robots = {
    qrX16: { ...state.robots.qrX16, ...plain.robots?.qrX16 },
    ch2019: { ...state.robots.ch2019, ...plain.robots?.ch2019 },
  };
  state.lastTelemetry = latest;
}

export async function startSimulator(io, { intervalMs } = {}) {
  ioRef = io ?? ioRef;
  if (typeof intervalMs === 'number' && intervalMs > 0) state.intervalMs = intervalMs;
  state.running = true;
  if (state.timer) return getSimulatorState();

  try {
    await hydrateFromDb();
  } catch (error) {
    console.warn(`[simulator] Hydratation impossible : ${error.message}`);
  }

  scheduleLoop();
  console.log(`[simulator] Boucle active — une mesure toutes les ${state.intervalMs} ms.`);
  return getSimulatorState();
}

export function stopSimulator() {
  state.running = false;
  clearTimeout(state.timer);
  state.timer = null;
  console.log('[simulator] Boucle arrêtée.');
}

export function getSimulatorState() {
  return {
    running: state.running,
    scenario: state.scenario,
    ticks: state.ticks,
    intervalMs: state.intervalMs,
    lastTelemetryId: state.lastTelemetry?._id ?? null,
    vigilance: getVigilanceState(),
  };
}

export async function recallRobot({
  io = ioRef,
  robotId = 'qrX16',
  destination = 'helipad',
  trigger = 'operator',
  reason = 'Rappel vers l’hélisurface',
} = {}) {
  if (robotId !== 'qrX16') {
    const error = new Error(`Robot non mobile en rappel : ${robotId}`);
    error.statusCode = 400;
    throw error;
  }

  state.robots.qrX16.status = 'moving';
  state.robots.qrX16.mode = 'rappel';
  state.robots.qrX16.note = 'Transit auto • Hélisurface';

  const command = {
    robot: 'qrX16',
    action: 'recall',
    destination,
    trigger,
    reason,
    issuedAt: new Date().toISOString(),
  };

  if (io) io.emit('robot:command', command);

  const robotState = { robot: 'qrX16', ...state.robots.qrX16, command };
  if (io) io.emit('robot:update', robotState);

  try {
    await Telemetry.findOneAndUpdate(
      {},
      { $set: { 'robots.qrX16': state.robots.qrX16 } },
      { sort: { recordedAt: -1 }, new: true }
    );
  } catch (error) {
    console.warn(`[simulator] Persistance du rappel impossible : ${error.message}`);
  }

  return robotState;
}

function normalizeScenario(type) {
  if (type === 'snake_ch2019') return 'snake';
  return type;
}

async function activeAlerts() {
  return Alert.find({ status: 'active' }).sort({ createdAt: -1 });
}

export async function triggerScenario(type, io = ioRef) {
  const scenario = normalizeScenario(type);
  const allowed = ['heatstroke', 'snake', 'vigilance', 'equipment_warning', 'clear'];

  if (!allowed.includes(scenario)) {
    const error = new Error(
      `Scénario inconnu « ${type} ». Valeurs acceptées : heatstroke, snake, vigilance, equipment_warning, clear.`
    );
    error.statusCode = 400;
    throw error;
  }

  ioRef = io ?? ioRef;
  let vigilance = null;

  switch (scenario) {
    case 'heatstroke': {
      state.scenario = 'heatstroke';
      Object.assign(state.environment, HEATWAVE.environment);
      Object.assign(state.physiology, HEATWAVE.physiology);
      await tick(io);
      break;
    }

    case 'snake': {
      state.robots.ch2019.status = 'warning';
      state.robots.ch2019.mode = 'alerte_faune';
      state.robots.ch2019.note = 'Serpent détecté à 12 m Nord';
      state.robots.ch2019.lastScanAt = new Date();

      const existing = await Alert.findOne({
        type: 'snake_ch2019',
        status: { $in: ['active', 'acknowledged'] },
      });
      if (!existing) {
        const alert = await Alert.create({
          type: 'snake_ch2019',
          severity: 'critical',
          message: 'Serpent détecté à 12 m Nord — rester en zone sûre',
          recommendedAction:
            'Ne pas avancer, maintenir CH2019 en barrage, contourner par le Sud et informer Star Command.',
          source: 'sensor',
          metadata: { robot: 'ch2019', distanceM: 12, bearing: 'Nord' },
        });
        if (io) io.emit('alert:triggered', alert.toObject());
        await escalateAlert(alert, io, { type: 'alert_escalation' });
      }

      await tick(io);
      if (io) {
        io.emit('robot:update', {
          robot: 'ch2019',
          ...state.robots.ch2019,
          threat: { type: 'snake', distanceM: 12, bearing: 'Nord' },
        });
      }
      break;
    }

    case 'vigilance': {
      state.physiology.vigilanceScore = 62;
      state.physiology.heartRateBpm = 126;
      await tick(io);
      const result = await startVigilanceCheck(io, { source: 'simulator', score: 62 });
      vigilance = result;
      break;
    }

    case 'equipment_warning': {
      state.robots.qrX16.batteryPct = 18;
      state.robots.qrX16.status = 'warning';
      state.robots.qrX16.note = 'Batterie critique — recharge requise';
      await tick(io);
      break;
    }

    case 'clear': {
      state.scenario = 'nominal';
      Object.assign(state.environment, NOMINAL.environment);
      Object.assign(state.physiology, {
        heartRateBpm: 114,
        hydrationPct: 76,
        coreTempC: 37.1,
        vigilanceScore: 88,
        cadenceKmh: 4.1,
      });
      state.robots = {
        qrX16: { ...NOMINAL.robots.qrX16 },
        ch2019: { ...NOMINAL.robots.ch2019 },
      };

      const active = await Alert.find({ status: { $in: ['active', 'acknowledged'] } });
      for (const alert of active) {
        alert.status = 'cleared';
        alert.clearedAt = new Date();
        await alert.save();
        if (io) io.emit('alert:updated', alert.toObject());
      }

      await tick(io);
      break;
    }

    default:
      break;
  }

  return {
    scenario: state.scenario,
    requested: scenario,
    telemetry: state.lastTelemetry?.toPublicJSON?.() ?? null,
    alerts: await activeAlerts(),
    vigilance: vigilance ?? getVigilanceState(),
    robot: scenario === 'snake' ? { robot: 'ch2019', ...state.robots.ch2019 } : undefined,
  };
}
