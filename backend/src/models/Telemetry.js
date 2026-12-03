import mongoose from 'mongoose';

const { Schema } = mongoose;

const forecastSchema = new Schema(
  {
    at: { type: Date, required: true },
    airTempC: { type: Number, required: true },
    note: { type: String, default: '' },
  },
  { _id: false }
);

const robotSchema = new Schema(
  {
    status: {
      type: String,
      enum: ['nominal', 'active', 'standby', 'moving', 'charging', 'warning', 'offline'],
      default: 'standby',
    },
    batteryPct: { type: Number, min: 0, max: 100, default: 100 },
    mode: { type: String, default: '' },
    payloadKg: { type: Number, default: 0 },
    perimeterM: { type: Number, default: 0 },
    distanceToHelipadKm: { type: Number, default: 0 },
    lastScanAt: { type: Date, default: null },
    note: { type: String, default: '' },
  },
  { _id: false }
);

const telemetrySchema = new Schema(
  {
    recordedAt: { type: Date, default: Date.now, index: true },
    source: {
      type: String,
      enum: ['sensor', 'simulator', 'manual'],
      default: 'simulator',
    },
    environment: {
      soilTempC: { type: Number, required: true },
      airTempC: { type: Number, required: true },
      humidityPct: { type: Number, required: true, min: 0, max: 100 },
      windKmh: { type: Number, required: true, min: 0 },
      windDirection: { type: String, default: 'SO' },
      forecast: { type: [forecastSchema], default: [] },
    },
    position: {
      lat: { type: Number, default: -24.636 },
      lng: { type: Number, default: 15.312 },
      headingDeg: { type: Number, default: 42, min: 0, max: 359 },
      distanceToBaseKm: { type: Number, default: 1.4, min: 0 },
      distanceToHelipadKm: { type: Number, default: 3.8, min: 0 },
      sector: { type: String, default: 'Nord' },
    },
    robots: {
      qrX16: { type: robotSchema, default: () => ({}) },
      ch2019: { type: robotSchema, default: () => ({}) },
    },
    physiology: {
      heartRateBpm: { type: Number, default: 90, min: 0 },
      cadenceKmh: { type: Number, default: 0, min: 0 },
      hydrationPct: { type: Number, default: 80, min: 0, max: 100 },
      coreTempC: { type: Number, default: 37, min: 30, max: 45 },
      vigilanceScore: { type: Number, default: 90, min: 0, max: 100 },
    },
    risk: {
      thermalLevel: {
        type: String,
        enum: ['low', 'moderate', 'high', 'extreme'],
        default: 'low',
      },
      thermalScore: { type: Number, default: 0, min: 0, max: 100 },
      heatstrokeRisk: { type: Boolean, default: false },
      recommendation: { type: String, default: '' },
      flags: { type: [String], default: [] },
    },
  },
  { timestamps: true }
);

telemetrySchema.index({ recordedAt: -1 });

telemetrySchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id,
    recordedAt: this.recordedAt,
    source: this.source,
    environment: this.environment,
    position: this.position,
    robots: this.robots,
    physiology: this.physiology,
    risk: this.risk,
  };
};

export const Telemetry = mongoose.model('Telemetry', telemetrySchema);
