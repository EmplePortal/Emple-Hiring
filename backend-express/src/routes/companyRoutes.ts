import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/authMiddleware';
import * as companyController from '../controllers/companyController';

const router = Router();

// All routes require authentication and company role
router.use(authenticate);
router.use(requireRole(['company']));

// Profile routes
router.get('/profile', companyController.getProfile);
router.put('/profile', companyController.updateProfile);

// Job routes
router.get('/jobs', companyController.listCompanyJobs);
router.post('/jobs', companyController.createCompanyJob);
router.get('/jobs/:job_id/export-applicants', companyController.exportJobApplicants);
router.get('/jobs/:job_id/applications', companyController.listJobApplications);
router.get('/jobs/:job_id', companyController.getCompanyJob);
router.put('/jobs/:job_id', companyController.updateCompanyJob);

// Applicant routes
router.get('/applicants/export', companyController.exportAllApplicants);
router.get('/applicants', companyController.listAllApplicants);

// Application management routes
router.post('/applications/:application_id/status', companyController.updateApplicationStatus);
router.post('/applications/:application_id/assign-assessment', companyController.assignAssessment);
router.post('/applications/:application_id/shortlist', companyController.shortlistApplication);
router.post('/applications/:application_id/reject', companyController.rejectApplication);
router.post('/applications/:application_id/offer', companyController.offerApplication);

export default router;
