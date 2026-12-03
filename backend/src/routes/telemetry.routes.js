import { Router } from 'express';
import {
  createTelemetry,
  getLatestTelemetry,
  getTelemetryHistory,
} from '../controllers/telemetry.controller.js';

export const telemetryRouter = Router();

telemetryRouter.get('/latest', getLatestTelemetry);
telemetryRouter.get('/history', getTelemetryHistory);
telemetryRouter.post('/', createTelemetry);
