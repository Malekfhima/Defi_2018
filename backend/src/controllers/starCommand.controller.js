import {
  FRAME_STATUSES,
  FRAME_TYPES,
  StarCommandFrame,
} from '../models/StarCommandFrame.js';
import { sendTelemetryReport } from '../services/starCommandService.js';
import {
  confirmVigilance,
  getVigilanceState,
  startVigilanceCheck,
} from '../services/vigilanceService.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

export const getFrames = asyncHandler(async (req, res) => {
  const rawLimit = Number(req.query.limit ?? 50);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 200) : 50;
  const filter = {};

  if (req.query.status) {
    if (!FRAME_STATUSES.includes(req.query.status)) {
      throw badRequest(`Statut invalide. Valeurs acceptées : ${FRAME_STATUSES.join(', ')}.`);
    }
    filter['link.status'] = req.query.status;
  }

  if (req.query.type) {
    if (!FRAME_TYPES.includes(req.query.type)) {
      throw badRequest(`Type invalide. Valeurs acceptées : ${FRAME_TYPES.join(', ')}.`);
    }
    filter.type = req.query.type;
  }

  const data = await StarCommandFrame.find(filter).sort({ sentAt: -1 }).limit(limit);
  res.json({ count: data.length, limit, data });
});

export const syncStarCommand = asyncHandler(async (req, res) => {
  const { type = 'manual_sync', priority = 'routine', note } = req.body ?? {};

  const allowedTypes = ['manual_sync', 'telemetry_report', 'sos'];
  if (!allowedTypes.includes(type)) {
    throw badRequest(`Type de trame non autorisé en synchronisation : ${type}.`);
  }
  if (!['routine', 'urgent', 'critical'].includes(priority)) {
    throw badRequest('« priority » invalide : routine, urgent ou critical.');
  }

  const frame = await sendTelemetryReport({
    io: req.app.get('io'),
    type,
    priority,
    note: typeof note === 'string' ? note : '',
  });

  res.status(202).json({
    message: 'Trame transmise au QG Star Command (liaison satellite simulée).',
    data: frame,
  });
});

export const vigilanceCheck = asyncHandler(async (req, res) => {
  const { action, score, operator } = req.body ?? {};

  if (!['start', 'confirm'].includes(action)) {
    throw badRequest('« action » requis : start (lance le compte à rebours) ou confirm (je vais bien).');
  }

  const io = req.app.get('io');

  if (action === 'start') {
    const result = await startVigilanceCheck(io, { source: 'operator', score: score ?? null });
    if (result.alreadyPending) {
      return res.status(409).json({
        error: 'VIGILANCE_ALREADY_PENDING',
        message: 'Un cycle de vigilance est déjà en attente de confirmation.',
        data: result,
      });
    }
    return res.status(202).json({
      message: `Vérification de vigilance envoyée. Escalade SOS sans réponse dans ${
        result.timeoutMs / 1000
      } s.`,
      data: {
        frame: result.frame,
        deadline: result.deadline,
        timeoutMs: result.timeoutMs,
      },
    });
  }

  const result = await confirmVigilance(io, {
    score: typeof score === 'number' ? score : 88,
    ...(operator ? { operator } : {}),
  });

  if (!result.confirmed) {
    return res.status(409).json({
      error: 'NO_VIGILANCE_PENDING',
      message: result.reason,
      data: getVigilanceState(),
    });
  }

  res.json({
    message: 'Conscience confirmée — cycle de vigilance clôturé.',
    data: { frame: result.frame, clearedAlerts: result.clearedAlerts },
  });
});
