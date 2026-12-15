import { Router } from 'express';
import { optionalAuth } from '../../middleware/auth.middleware';
import { validateBody } from '../../middleware/validate.middleware';
import { listQuizQuestions, submitQuiz } from './quizzes.controller';
import { submitQuizSchema } from './quizzes.schema';

const router = Router();

router.get('/', listQuizQuestions);
router.post('/:villageId/submit', optionalAuth, validateBody(submitQuizSchema), submitQuiz);

export default router;
