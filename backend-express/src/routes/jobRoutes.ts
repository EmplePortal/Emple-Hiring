import { Router } from 'express';
import { listJobs, getJobDetail, createJob } from '../controllers/jobController';
import { authenticate, requireRole } from '../middleware/authMiddleware';

const router = Router();

router.get('/', listJobs);
router.get('/:job_id', getJobDetail);
router.post('/', authenticate as any, requireRole(['company']) as any, createJob as any);

export default router;
