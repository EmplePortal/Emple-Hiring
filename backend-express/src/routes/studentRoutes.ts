import { Router } from 'express';
import multer from 'multer';
import { authenticate, requireRole } from '../middleware/authMiddleware';
import * as studentController from '../controllers/studentController';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// All routes require authentication and student role
router.use(authenticate);
router.use(requireRole(['student']));

// Profile routes
router.get('/profile', studentController.getProfile);
router.put('/profile', studentController.updateProfile);

// File upload routes
router.post('/photo/upload', upload.single('file'), studentController.uploadPhoto);
router.post('/document/upload', upload.single('file'), studentController.uploadDocument);
router.get('/resumes', studentController.listResumes);
router.post('/resumes/upload', upload.single('file'), studentController.uploadResume);
router.delete('/resumes/:resume_id', studentController.deleteResume);

// Job and application routes
router.get('/jobs', studentController.listJobsForStudent);
router.get('/applications', studentController.listStudentApplications);

export default router;
