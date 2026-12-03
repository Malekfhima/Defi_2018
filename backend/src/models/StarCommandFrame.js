import crypto from 'node:crypto';
import mongoose from 'mongoose';

const { Schema } = mongoose;

export const FRAME_TYPES = [
  'telemetry_report',
  'vigilance_check',
  'alert_escalation',
  'sos',
  'manual_sync',
];

export const FRAME_STATUSES = ['queued', 'transmitting', 'delivered', 'failed'];

const starCommandFrameSchema = new Schema(
  {
    frameId: {
      type: String,
      unique: true,
      default: () => crypto.randomUUID(),
    },
    type: { type: String, enum: FRAME_TYPES, required: true, index: true },
    priority: {
      type: String,
      enum: ['routine', 'urgent', 'critical'],
      default: 'routine',
    },
    payload: { type: Schema.Types.Mixed, default: {} },
    sentAt: { type: Date, default: Date.now, index: true },
    link: {
      status: { type: String, enum: FRAME_STATUSES, default: 'queued', index: true },
      latencyMs: { type: Number, default: null },
      attempts: { type: Number, default: 0 },
      lastAttemptAt: { type: Date, default: null },
      nextAttemptAt: { type: Date, default: null },
      satelliteWindow: { type: String, default: 'NAMIB-SAT-2 / 1.1s' },
    },
    vigilance: {
      status: {
        type: String,
        enum: ['unknown', 'ok', 'pending_confirmation', 'escalated'],
        default: 'unknown',
      },
      score: { type: Number, default: null, min: 0, max: 100 },
      responseDeadlineAt: { type: Date, default: null },
      confirmedAt: { type: Date, default: null },
    },
    ack: {
      received: { type: Boolean, default: false },
      receivedAt: { type: Date, default: null },
      operator: { type: String, default: null },
      message: { type: String, default: '' },
    },
    alertId: { type: Schema.Types.ObjectId, ref: 'Alert', default: null },
  },
  { timestamps: true }
);

starCommandFrameSchema.index({ sentAt: -1 });

export const StarCommandFrame = mongoose.model('StarCommandFrame', starCommandFrameSchema);
