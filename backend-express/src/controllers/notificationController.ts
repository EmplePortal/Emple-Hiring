import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import db from '../config/db';

export const listNotifications = (req: AuthRequest, res: Response) => {
  try {
    const notifications = db.prepare(`
      SELECT * FROM notifications
      WHERE user_id = ?
      ORDER BY created_at DESC
    `).all(req.user!.id);
    
    return res.json(notifications);
  } catch (error) {
    console.error('List notifications error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const markNotificationRead = (req: AuthRequest, res: Response) => {
  try {
    const { notification_id } = req.params;
    
    const notification = db.prepare(`
      SELECT * FROM notifications
      WHERE id = ? AND user_id = ?
    `).get(notification_id, req.user!.id) as any;
    
    if (!notification) {
      return res.status(404).json({ detail: 'Notification not found' });
    }
    
    db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(notification_id);
    
    const updated = db.prepare('SELECT * FROM notifications WHERE id = ?').get(notification_id);
    return res.json(updated);
  } catch (error) {
    console.error('Mark notification read error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};
