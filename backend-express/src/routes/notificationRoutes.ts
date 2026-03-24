import { Router } from 'express';
import { authenticate } from '../middleware/authMiddleware';
import * as notificationController from '../controllers/notificationController';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/', notificationController.listNotifications);
router.patch('/:notification_id/read', notificationController.markNotificationRead);

export default router;
