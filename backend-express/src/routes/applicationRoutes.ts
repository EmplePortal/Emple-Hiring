import { Router } from 'express';
import { applyToJob, listMyApplications } from '../controllers/applicationController';
import { authenticate, requireRole } from '../middleware/authMiddleware';

const router = Router();

router.post('/', authenticate as any, requireRole(['student']) as any, applyToJob as any);
router.get('/', authenticate as any, requireRole(['student']) as any, listMyApplications as any);

export default router;
