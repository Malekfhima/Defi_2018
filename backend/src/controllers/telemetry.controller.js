import { Telemetry } from '../models/Telemetry.js';
import { assessThermalRisk } from '../services/riskEngine.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

export const getLatestTelemetry = asyncHandler(async (req, res) => {
  const latest = await Telemetry.findOne().sort({ recordedAt: -1 });
  if (!latest) {
    return res.status(404).json({
      error: 'NO_TELEMETRY',
      message: 'Aucune mesure enregistrée. Attendez le prochain tick du simulateur.',
    });
  }
  res.json({ data: latest.toPublicJSON() });
});

export const getTelemetryHistory = asyncHandler(async (req, res) => {
  const rawLimit = Number(req.query.limit ?? 60);
  if (!Number.isFinite(rawLimit) || rawLimit < 1) {
    throw badRequest('Le paramètre « limit » doit être un entier supérieur à 0.');
  }
  const limit = Math.min(Math.floor(rawLimit), 500);
  const filter = {};

  if (req.query.from || req.query.to) {
    filter.recordedAt = {};
    if (req.query.from) {
      const from = new Date(req.query.from);
      if (Number.isNaN(from.getTime())) throw badRequest('Paramètre « from » invalide (ISO 8601 attendu).');
      filter.recordedAt.$gte = from;
    }
    if (req.query.to) {
      const to = new Date(req.query.to);
      if (Number.isNaN(to.getTime())) throw badRequest('Paramètre « to » invalide (ISO 8601 attendu).');
      filter.recordedAt.$lte = to;
    }
  }

  const docs = await Telemetry.find(filter).sort({ recordedAt: -1 }).limit(limit);
  const data = docs.map((doc) => doc.toPublicJSON()).reverse();

  res.json({ count: data.length, limit, data });
});

export const createTelemetry = asyncHandler(async (req, res) => {
  const { environment, position, robots, physiology } = req.body ?? {};

  if (!environment || typeof environment !== 'object') {
    throw badRequest('Le champ « environment » est requis.');
  }

  const requiredFields = ['soilTempC', 'airTempC', 'humidityPct', 'windKmh'];
  const missing = requiredFields.filter((field) => typeof environment[field] !== 'number');
  if (missing.length > 0) {
    throw badRequest(
      `Champs numériques manquants dans « environment » : ${missing.join(', ')}.`
    );
  }

  if (environment.humidityPct < 0 || environment.humidityPct > 100) {
    throw badRequest('« environment.humidityPct » doit être compris entre 0 et 100.');
  }

  const risk = assessThermalRisk(environment, physiology ?? {});

  const telemetry = await Telemetry.create({
    recordedAt: new Date(),
    source: 'manual',
    environment,
    ...(position ? { position } : {}),
    ...(robots ? { robots } : {}),
    ...(physiology ? { physiology } : {}),
    risk,
  });

  const io = req.app.get('io');
  if (io) io.emit('telemetry:update', telemetry.toPublicJSON());

  res.status(201).json({ data: telemetry.toPublicJSON() });
});
