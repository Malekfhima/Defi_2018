import 'dotenv/config';

function numberFromEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

export const env = {
  port: numberFromEnv('PORT', 4000),
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/namib_survival',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  simulatorEnabled: process.env.SIMULATOR_ENABLED !== 'false',
  simulatorIntervalMs: numberFromEnv('SIMULATOR_INTERVAL_MS', 5000),
  satelliteFailureRate: numberFromEnv('SATELLITE_FAILURE_RATE', 0.15),
  satelliteMinLatencyMs: numberFromEnv('SATELLITE_MIN_LATENCY_MS', 800),
  satelliteMaxLatencyMs: numberFromEnv('SATELLITE_MAX_LATENCY_MS', 2200),
  vigilanceTimeoutMs: numberFromEnv('VIGILANCE_TIMEOUT_MS', 30000),
  nodeEnv: process.env.NODE_ENV || 'development',
};
