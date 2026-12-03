import mongoose from 'mongoose';

const { Schema } = mongoose;

export const CHECKLIST_MODES = ['short_walk', 'raid_4_days'];

const checklistItemSchema = new Schema(
  {
    key: { type: String, required: true },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: ['eau', 'communication', 'navigation', 'medical', 'energie', 'securite'],
      default: 'securite',
    },
    icon: { type: String, default: 'inventory_2' },
    weightKg: { type: Number, default: 0, min: 0 },
    present: { type: Boolean, default: false },
    operational: { type: Boolean, default: false },
    quantity: { type: Number, default: 0, min: 0 },
    requiredQuantity: { type: Number, default: 0, min: 0 },
    unit: { type: String, default: 'u' },
    batteryPct: { type: Number, default: null, min: 0, max: 100 },
    minBatteryPct: { type: Number, default: null, min: 0, max: 100 },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const campTaskSchema = new Schema(
  {
    key: { type: String, required: true },
    title: { type: String, required: true },
    icon: { type: String, default: 'checklist' },
    done: { type: Boolean, default: false },
    lastDoneAt: { type: Date, default: null },
    note: { type: String, default: '' },
  },
  { _id: false }
);

const missionChecklistSchema = new Schema(
  {
    mode: { type: String, enum: CHECKLIST_MODES, required: true, unique: true },
    label: { type: String, required: true },
    durationHours: { type: Number, required: true, min: 0 },
    requiredWaterLiters: { type: Number, required: true, min: 0 },
    requiredFoodDays: { type: Number, required: true, min: 0 },
    items: { type: [checklistItemSchema], default: [] },
    campTasks: { type: [campTaskSchema], default: [] },
  },
  { timestamps: true }
);

export const MissionChecklist = mongoose.model('MissionChecklist', missionChecklistSchema);
