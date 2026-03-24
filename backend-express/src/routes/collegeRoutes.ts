import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/authMiddleware';
import * as collegeController from '../controllers/collegeController';

const router = Router();

// All routes require authentication and college role
router.use(authenticate);
router.use(requireRole(['college']));

// Profile routes
router.get('/profile', collegeController.getProfile);
router.put('/profile', collegeController.updateProfile);

// Student management routes
router.get('/students', collegeController.listStudents);
router.patch('/students/:student_id/verify', collegeController.verifyStudent);
router.patch('/students/:student_id/placement-status', collegeController.updateStudentPlacementStatus);

// Job routes
router.get('/jobs', collegeController.listCollegeJobs);

// Placement drive routes
router.get('/drives', collegeController.listCollegeDrives);
router.post('/drives', collegeController.schedulePlacementDrive);
router.post('/drives/:drive_id/confirm', collegeController.confirmDrive);

export default router;
