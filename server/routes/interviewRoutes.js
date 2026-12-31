import express from 'express';
import { body } from 'express-validator';
import {
  startInterview,
  submitAnswer,
  getInterviewSession,
  getInterviewHistory,
  getAnalytics,
  revealCodingHint,
} from '../controllers/interviewController.js';
import { protect } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validation.js';

const router = express.Router();

router.use(protect); // All routes require authentication

router.post(
  '/start',
  [
    body('role').isString().trim().isLength({ min: 2, max: 100 }).withMessage('Enter a role between 2 and 100 characters.'),
    body('difficulty').isIn(['Beginner', 'Intermediate', 'Advanced']).withMessage('Invalid difficulty'),
    body('interviewType').isIn(['Technical', 'HR', 'Mixed', 'Coding', 'System Design']).withMessage('Invalid interview type'),
    body('resumeId').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('Select a valid resume.'),
    body('totalQuestions').optional().custom((value, { req }) => {
      const allowed = req.body.interviewType === 'Coding' ? [1, 2, 3] : req.body.interviewType === 'System Design' ? [1, 2] : [5, 7, 10];
      return allowed.includes(Number(value));
    }).withMessage('Choose an allowed question count for this interview format.'),
  ],
  handleValidationErrors,
  startInterview
);

router.post(
  '/:sessionId/answer',
  [
    body('answer').notEmpty().withMessage('Answer is required'),
    body('diagram').optional().isObject().withMessage('Diagram must be an object.'),
    body('communicationMetrics').optional().isObject().withMessage('Communication metrics must be an object.'),
  ],
  handleValidationErrors,
  submitAnswer
);

router.post('/:sessionId/hint', revealCodingHint);

router.get('/analytics/overview', getAnalytics);
router.get('/', getInterviewHistory);
router.get('/:sessionId', getInterviewSession);

export default router;

