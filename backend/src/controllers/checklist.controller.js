import mongoose from 'mongoose';
import { MissionChecklist } from '../models/MissionChecklist.js';
import {
  evaluateChecklist,
  isChecklistMode,
  serializeChecklist,
} from '../services/checklistService.js';
import { CHECKLIST_SEEDS } from '../data/checklistSeed.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const ITEM_MUTABLE_FIELDS = [
  'present',
  'operational',
  'quantity',
  'batteryPct',
  'notes',
];

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

async function findChecklist(req) {
  const { id } = req.params;
  const mode = req.query.mode || req.body?.mode;

  if (mongoose.isValidObjectId(id)) {
    const checklist = await MissionChecklist.findById(id);
    if (!checklist) {
      const error = new Error('Check-list introuvable.');
      error.statusCode = 404;
      throw error;
    }
    return { checklist, itemKey: req.body?.itemKey ?? null };
  }

  if (!isChecklistMode(mode)) {
    throw badRequest(
      'Paramètre « mode » requis et valide : short_walk ou raid_4_days.'
    );
  }

  const checklist = await MissionChecklist.findOne({ mode });
  if (!checklist) {
    const error = new Error(`Aucune check-list pour le mode « ${mode} ». Lancez le seed.`);
    error.statusCode = 404;
    throw error;
  }

  return { checklist, itemKey: req.body?.itemKey ?? id };
}

export const getChecklist = asyncHandler(async (req, res) => {
  const mode = req.query.mode ?? 'short_walk';
  if (!isChecklistMode(mode)) {
    throw badRequest('Mode invalide. Valeurs acceptées : short_walk, raid_4_days.');
  }

  const checklist = await MissionChecklist.findOne({ mode });
  if (!checklist) {
    return res.status(404).json({
      error: 'CHECKLIST_NOT_FOUND',
      message: `Aucune check-list pour le mode « ${mode} ». Lancez le seed.`,
    });
  }

  res.json({ data: serializeChecklist(checklist) });
});

export const updateChecklist = asyncHandler(async (req, res) => {
  const { checklist, itemKey } = await findChecklist(req);
  const body = req.body ?? {};
  const io = req.app.get('io');

  // Mise à jour d'une tâche de protocole / maintenance du camp.
  if (body.campTaskKey) {
    if (typeof body.done !== 'boolean') {
      throw badRequest('« done » (booléen) est requis pour une tâche de camp.');
    }
    const task = checklist.campTasks.find((campTask) => campTask.key === body.campTaskKey);
    if (!task) {
      return res.status(404).json({
        error: 'CAMP_TASK_NOT_FOUND',
        message: `Tâche de camp inconnue : ${body.campTaskKey}`,
      });
    }
    task.done = body.done;
    task.lastDoneAt = body.done ? new Date() : null;
    if (typeof body.note === 'string') task.note = body.note;
    await checklist.save();

    const payload = serializeChecklist(checklist);
    if (io) io.emit('checklist:update', payload);
    return res.json({ data: payload });
  }

  if (!itemKey) {
    throw badRequest(
      'Indiquez un item dans « itemKey » ou passez la clé d’item en paramètre d’URL.'
    );
  }

  const item = checklist.items.find((checklistItem) => checklistItem.key === itemKey);
  if (!item) {
    return res.status(404).json({
      error: 'CHECKLIST_ITEM_NOT_FOUND',
      message: `Item de paquetage inconnu : ${itemKey}`,
    });
  }

  const providedFields = ITEM_MUTABLE_FIELDS.filter((field) => body[field] !== undefined);
  if (providedFields.length === 0) {
    throw badRequest(
      `Aucun champ à mettre à jour. Champs acceptés : ${ITEM_MUTABLE_FIELDS.join(', ')}.`
    );
  }

  for (const field of providedFields) {
    if (field === 'present' || field === 'operational') {
      if (typeof body[field] !== 'boolean') throw badRequest(`« ${field} » doit être un booléen.`);
      item[field] = body[field];
    } else if (field === 'quantity') {
      if (typeof body.quantity !== 'number' || body.quantity < 0) {
        throw badRequest('« quantity » doit être un nombre positif ou nul.');
      }
      item.quantity = body.quantity;
    } else if (field === 'batteryPct') {
      if (body.batteryPct !== null && (typeof body.batteryPct !== 'number' || body.batteryPct < 0 || body.batteryPct > 100)) {
        throw badRequest('« batteryPct » doit être null ou un nombre entre 0 et 100.');
      }
      item.batteryPct = body.batteryPct;
    } else if (field === 'notes') {
      if (typeof body.notes !== 'string') throw badRequest('« notes » doit être une chaîne.');
      item.notes = body.notes;
    }
  }

  await checklist.save();

  const payload = serializeChecklist(checklist);
  if (io) io.emit('checklist:update', payload);

  res.json({ data: payload, compliance: evaluateChecklist(checklist) });
});

export const resetChecklist = asyncHandler(async (req, res) => {
  const mode = req.body?.mode ?? req.query.mode;
  if (!isChecklistMode(mode)) {
    throw badRequest('« mode » requis et valide : short_walk ou raid_4_days.');
  }

  const scope = req.body?.scope ?? 'all';
  if (!['all', 'items', 'camp'].includes(scope)) {
    throw badRequest('« scope » invalide : all, items ou camp.');
  }

  const seed = CHECKLIST_SEEDS.find((profile) => profile.mode === mode);
  if (!seed) {
    const error = new Error(`Profil de seed absent pour « ${mode} ».`);
    error.statusCode = 500;
    throw error;
  }

  const checklist =
    (await MissionChecklist.findOne({ mode })) ?? new MissionChecklist({ mode });

  checklist.label = seed.label;
  checklist.durationHours = seed.durationHours;
  checklist.requiredWaterLiters = seed.requiredWaterLiters;
  checklist.requiredFoodDays = seed.requiredFoodDays;

  if (scope === 'all' || scope === 'items') {
    checklist.items = seed.items.map((item) => ({ ...item }));
  }
  if (scope === 'all' || scope === 'camp') {
    checklist.campTasks = seed.campTasks.map((task) => ({ ...task }));
  }

  await checklist.save();

  const payload = serializeChecklist(checklist);
  const io = req.app.get('io');
  if (io) io.emit('checklist:update', payload);

  res.json({
    message: `Check-list « ${mode} » réinitialisée (${scope}).`,
    data: payload,
  });
});
