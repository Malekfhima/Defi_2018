import { Router } from 'express';
import {
  getFrames,
  syncStarCommand,
  vigilanceCheck,
} from '../controllers/starCommand.controller.js';

export const starCommandRouter = Router();

starCommandRouter.get('/frames', getFrames);
starCommandRouter.post('/sync', syncStarCommand);
starCommandRouter.post('/vigilance-check', vigilanceCheck);
