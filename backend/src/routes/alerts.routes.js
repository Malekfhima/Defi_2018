import { Router } from 'express';
import {
  acknowledgeAlert,
  getActiveAlerts,
  getAlertHistory,
  simulateAlert,
} from '../controllers/alerts.controller.js';

export const alertsRouter = Router();

alertsRouter.get('/active', getActiveAlerts);
alertsRouter.get('/history', getAlertHistory);
alertsRouter.post('/simulate', simulateAlert);
alertsRouter.patch('/:id/ack', acknowledgeAlert);
