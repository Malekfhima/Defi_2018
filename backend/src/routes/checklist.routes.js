import { Router } from 'express';
import {
  getChecklist,
  resetChecklist,
  updateChecklist,
} from '../controllers/checklist.controller.js';

export const checklistRouter = Router();

checklistRouter.get('/', getChecklist);
checklistRouter.patch('/:id', updateChecklist);
checklistRouter.post('/reset', resetChecklist);
