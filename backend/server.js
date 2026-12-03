import http from 'node:http';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';

import { dbStatus, disconnectDB, connectDB, isDbConnected } from './src/config/db.js';
import { env } from './src/config/env.js';
import { errorHandler, notFoundHandler } from './src/middleware/errorHandler.js';
import { requireDb } from './src/middleware/requireDb.js';
import { alertsRouter } from './src/routes/alerts.routes.js';
import { checklistRouter } from './src/routes/checklist.routes.js';
import { starCommandRouter } from './src/routes/starCommand.routes.js';
import { telemetryRouter } from './src/routes/telemetry.routes.js';
import { seedDatabase } from './src/seed/seed.js';
import { getSimulatorState, startSimulator, stopSimulator } from './src/services/simulator.js';
import { resetVigilanceState } from './src/services/vigilanceService.js';
import { initTelemetrySocket } from './src/sockets/telemetrySocket.js';

const allowedOrigins =
  env.corsOrigin === '*' ? true : env.corsOrigin.split(',').map((origin) => origin.trim());

const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  const db = dbStatus();
  const healthy = isDbConnected();
  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    service: 'Solvia // Explorer Survival OS API',
    time: new Date().toISOString(),
    db,
    simulator: getSimulatorState(),
  });
});

app.use('/api/telemetry', requireDb, telemetryRouter);
app.use('/api/alerts', requireDb, alertsRouter);
app.use('/api/checklist', requireDb, checklistRouter);
app.use('/api/star-command', requireDb, starCommandRouter);

app.use(notFoundHandler);
app.use(errorHandler);

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PATCH'],
  },
});

app.set('io', io);
initTelemetrySocket(io);

let shuttingDown = false;

async function bootstrapData() {
  if (!isDbConnected()) {
    console.warn(
      '[boot] Mode dégradé : seed et simulateur inactifs tant que MongoDB n’est pas disponible.'
    );
    return;
  }

  await seedDatabase();

  if (env.simulatorEnabled) {
    await startSimulator(io);
  } else {
    console.log('[boot] Simulateur désactivé (SIMULATOR_ENABLED=false).');
  }
}

server.listen(env.port, '0.0.0.0', async () => {
  console.log('');
  console.log('  ███ Solvia // Explorer Survival OS — API');
  console.log(`  HTTP      → http://localhost:${env.port}/api/health`);
  console.log(`  Socket.io → ws://localhost:${env.port} (rooms: cockpit, star-command)`);
  console.log(`  MongoDB   → ${env.mongoUri}`);
  console.log('');

  await connectDB();
  try {
    await bootstrapData();
  } catch (error) {
    console.error(`[boot] Initialisation des données échouée : ${error.message}`);
  }
});

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n[server] ${signal} reçu — arrêt en cours…`);

  stopSimulator();
  resetVigilanceState();

  io.close();
  server.close(async () => {
    await disconnectDB();
    console.log('[server] Arrêt propre terminé.');
    process.exit(0);
  });

  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  console.error('[server] Promesse rejetée non gérée :', reason);
});

export { app, server, io };
