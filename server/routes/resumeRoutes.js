import express from 'express';
import { body, param } from 'express-validator';
import { createResume, deleteResume, listResumes } from '../controllers/resumeController.js';
import { protect } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validation.js';

const router = express.Router();
router.use(protect);
router.get('/', listResumes);
router.post('/', [
  body('fileName').isString().trim().isLength({ min: 1, max: 120 }),
  body('fileType').isIn(['pdf', 'docx']),
  body('text').isString().trim().isLength({ min: 80, max: 24_000 }),
], handleValidationErrors, createResume);
router.delete('/:resumeId', [param('resumeId').isInt({ min: 1 })], handleValidationErrors, deleteResume);

export default router;
