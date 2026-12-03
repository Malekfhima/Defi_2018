import mongoose from 'mongoose';
import { Alert, ALERT_TYPES } from '../models/Alert.js';
import { triggerScenario } from '../services/simulator.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

export const getActiveAlerts = asyncHandler(async (req, res) => {
  const data = await Alert.find({ status: 'active' }).sort({ createdAt: -1 });
  res.json({ count: data.length, data });
});

export const getAlertHistory = asyncHandler(async (req, res) => {
  const rawLimit = Number(req.query.limit ?? 50);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 200) : 50;
  const filter = {};

  if (req.query.type) {
    if (!ALERT_TYPES.includes(req.query.type)) {
      const error = new Error(`Type d’alerte inconnu : ${req.query.type}`);
      error.statusCode = 400;
      throw error;
    }
    filter.type = req.query.type;
  }
  if (req.query.status) filter.status = req.query.status;

  const data = await Alert.find(filter).sort({ createdAt: -1 }).limit(limit);
  res.json({ count: data.length, limit, data });
});

export const simulateAlert = asyncHandler(async (req, res) => {
  const { type } = req.body ?? {};
  if (!type || typeof type !== 'string') {
    const error = new Error(
      'Le champ « type » est requis : heatstroke, snake, vigilance, equipment_warning ou clear.'
    );
    error.statusCode = 400;
    throw error;
  }

  const result = await triggerScenario(type, req.app.get('io'));

  res.json({
    message:
      result.requested === 'clear'
        ? 'Scénario réinitialisé — conditions nominales.'
        : `Scénario « ${result.requested} » déclenché.`,
    scenario: result.requested,
    telemetry: result.telemetry,
    alerts: result.alerts,
    vigilance: result.vigilance,
    ...(result.robot ? { robot: result.robot } : {}),
  });
});

export const acknowledgeAlert = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    const error = new Error(`Identifiant d’alerte invalide : ${id}`);
    error.statusCode = 400;
    throw error;
  }

  const alert = await Alert.findById(id);
  if (!alert) {
    return res.status(404).json({ error: 'ALERT_NOT_FOUND', message: 'Alerte introuvable.' });
  }
  if (alert.status === 'cleared') {
    return res.status(409).json({
      error: 'ALERT_CLEARED',
      message: 'Cette alerte a déjà été clôturée par un scénario « clear ».',
    });
  }

  if (alert.status !== 'acknowledged') {
    alert.status = 'acknowledged';
    alert.acknowledgedBy = req.body?.operator || 'Explorateur Solvia';
    alert.acknowledgedAt = new Date();
    await alert.save();

    const io = req.app.get('io');
    if (io) io.emit('alert:updated', alert.toObject());
  }

  res.json({ data: alert });
});
