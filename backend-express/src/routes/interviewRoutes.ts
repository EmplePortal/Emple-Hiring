import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/authMiddleware';
import * as interviewController from '../controllers/interviewController';

const router = Router();
router.use(authenticate);

// Rounds (company only)
router.post('/rounds', requireRole(['company']), interviewController.createRound);
router.get('/rounds/job/:job_id', interviewController.getRoundsByJob);
router.put('/rounds/:round_id', requireRole(['company']), interviewController.updateRound);
router.delete('/rounds/:round_id', requireRole(['company']), interviewController.deleteRound);

// Dashboard & Analytics (company only)
router.get('/dashboard/stats', requireRole(['company']), interviewController.getDashboardStats);
router.get('/dashboard/candidates', requireRole(['company']), interviewController.getCandidatesInfo);
router.get('/analytics', requireRole(['company']), interviewController.getAnalytics);

// Evaluations
router.post('/evaluations', interviewController.submitEvaluation);
router.get('/evaluations/:interview_id', interviewController.getEvaluations);

// Recordings
router.post('/recordings', requireRole(['company']), interviewController.uploadRecording);
router.get('/recordings/:interview_id', requireRole(['company']), interviewController.getRecordings);

// Interviews CRUD
router.post('/', requireRole(['company']), interviewController.scheduleInterview);
router.get('/', interviewController.listInterviews);
router.get('/:interview_id', interviewController.getInterview);
router.put('/:interview_id', requireRole(['company']), interviewController.updateInterview);
router.patch('/:interview_id/disable', requireRole(['admin']), interviewController.disableInterview);
router.post('/:interview_id/delegate', requireRole(['company']), interviewController.delegateInterview);

export default router;
