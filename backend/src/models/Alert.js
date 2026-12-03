import mongoose from 'mongoose';

const { Schema } = mongoose;

export const ALERT_TYPES = [
  'heatstroke',
  'snake_ch2019',
  'vigilance_drop',
  'equipment_warning',
];

export const ALERT_SEVERITIES = ['info', 'warning', 'critical'];

export const ALERT_STATUSES = ['active', 'acknowledged', 'cleared'];

const alertSchema = new Schema(
  {
    type: { type: String, enum: ALERT_TYPES, required: true, index: true },
    severity: { type: String, enum: ALERT_SEVERITIES, required: true },
    message: { type: String, required: true, trim: true, maxlength: 240 },
    recommendedAction: { type: String, default: '', trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ALERT_STATUSES,
      default: 'active',
      index: true,
    },
    source: {
      type: String,
      enum: ['simulator', 'sensor', 'operator', 'star_command', 'system'],
      default: 'simulator',
    },
    metadata: { type: Schema.Types.Mixed, default: {} },
    acknowledgedBy: { type: String, default: null },
    acknowledgedAt: { type: Date, default: null },
    clearedAt: { type: Date, default: null },
    escalatedToStarCommand: { type: Boolean, default: false },
    starCommandFrameId: { type: Schema.Types.ObjectId, ref: 'StarCommandFrame', default: null },
  },
  { timestamps: true }
);

alertSchema.index({ status: 1, createdAt: -1 });
alertSchema.index({ type: 1, status: 1 });

alertSchema.methods.acknowledge = function acknowledge(operator = 'Explorateur Solvia') {
  this.status = 'acknowledged';
  this.acknowledgedBy = operator;
  this.acknowledgedAt = new Date();
  return this.save();
};

export const Alert = mongoose.model('Alert', alertSchema);
