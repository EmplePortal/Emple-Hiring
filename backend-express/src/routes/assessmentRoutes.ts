import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/authMiddleware';
import * as assessmentController from '../controllers/assessmentController';

const router = Router();
router.use(authenticate);

// Student attempts
router.get('/student/attempts', assessmentController.listStudentAttempts);

// Question banks
router.get('/question-banks/stats', requireRole(['company']), assessmentController.getQuestionBankStats);
router.get('/question-banks', assessmentController.listQuestionBanks);
router.post('/question-banks/', requireRole(['company']), assessmentController.createQuestionBank);
router.get('/question-banks/:bank_id/questions', assessmentController.getBankQuestions);
router.post('/question-banks/:bank_id/questions', requireRole(['company']), assessmentController.addQuestionToBank);
router.delete('/question-banks/:bank_id/questions/:question_id', requireRole(['company']), assessmentController.removeQuestionFromBank);
router.get('/question-banks/:bank_id', assessmentController.getQuestionBank);

// Questions
router.put('/questions/:question_id', requireRole(['company']), assessmentController.updateQuestion);

// Blueprints
router.get('/blueprints', assessmentController.listBlueprints);
router.get('/blueprints/:blueprint_id', assessmentController.getBlueprint);

// Assessments
router.get('/:assessment_id/attempt-status', assessmentController.getAttemptStatus);
router.get('/:assessment_id', assessmentController.getAssessment);
router.get('/', assessmentController.listAssessments);

export default router;
