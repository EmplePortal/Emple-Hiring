import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import db from '../config/db';

export const applyToJob = (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const student = db.prepare('SELECT id, user_id, college_id FROM students WHERE user_id = ?').get(userId) as any;

    if (!student) {
      return res.status(403).json({ detail: 'Student profile not found' });
    }

    const { job_id, resume_url } = req.body;

    const job = db.prepare('SELECT id, title, is_active FROM jobs WHERE id = ?').get(job_id) as any;
    if (!job || job.is_active !== 1) {
      return res.status(404).json({ detail: 'Job not found' });
    }

    const existing = db.prepare('SELECT id FROM applications WHERE job_id = ? AND student_id = ?').get(job_id, student.id) as any;
    if (existing) {
      return res.status(400).json({ detail: 'Already applied to this job' });
    }

    const now = new Date().toISOString().replace('T', ' ').replace('Z', '');
    const insertApp = db.prepare(`
      INSERT INTO applications (job_id, student_id, college_id, status, source, resume_url, applied_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insertApp.run(job_id, student.id, student.college_id, 'applied', 'direct', resume_url || null, now, now);
    const appId = result.lastInsertRowid;

    // Create notification
    db.prepare(`
      INSERT INTO notifications (user_id, type, title, message, data, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      student.user_id,
      'application_created',
      'Application submitted',
      `You applied to ${job.title}`,
      JSON.stringify({ job_id, application_id: appId }),
      0,
      now
    );

    return res.status(201).json({
      id: Number(appId),
      job_id,
      student_id: student.id,
      status: 'applied',
    });
  } catch (error) {
    console.error('Apply to job error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const listMyApplications = (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const student = db.prepare('SELECT id FROM students WHERE user_id = ?').get(userId) as any;

    if (!student) {
      return res.status(403).json({ detail: 'Student profile not found' });
    }

    const applications = db.prepare(`
      SELECT a.*, j.title as job_title, c.name as company_name
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN companies c ON j.company_id = c.id
      WHERE a.student_id = ?
    `).all(student.id) as any[];

    return res.json(applications);
  } catch (error) {
    console.error('List applications error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};
