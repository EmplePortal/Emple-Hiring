import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/authMiddleware';
import * as adminController from '../controllers/adminController';

const router = Router();
router.use(authenticate);
router.use(requireRole(['admin']));

router.get('/dashboard', adminController.getDashboard);
router.get('/users', adminController.listUsers);
router.get('/companies', adminController.listCompanies);
router.get('/companies/pending', adminController.pendingCompanies);
router.post('/companies/:company_id/approve', adminController.approveCompany);
router.post('/companies/:company_id/reject', adminController.rejectCompany);
router.get('/colleges', adminController.listColleges);
router.get('/colleges/pending', adminController.pendingColleges);
router.post('/colleges/:college_id/approve', adminController.approveCollege);
router.post('/colleges/:college_id/reject', adminController.rejectCollege);
router.get('/jobs', adminController.listAllJobs);

export default router;
