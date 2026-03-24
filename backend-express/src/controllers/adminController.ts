import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import db from '../config/db';

export const getDashboard = (req: AuthRequest, res: Response) => {
  try {
    const total_users = (db.prepare('SELECT COUNT(*) as count FROM users').get() as any).count;
    const total_jobs = (db.prepare('SELECT COUNT(*) as count FROM jobs').get() as any).count;
    const total_colleges = (db.prepare('SELECT COUNT(*) as count FROM colleges').get() as any).count;
    const total_companies = (db.prepare('SELECT COUNT(*) as count FROM companies').get() as any).count;
    const total_applications = (db.prepare('SELECT COUNT(*) as count FROM applications').get() as any).count;
    const shortlisted = (db.prepare("SELECT COUNT(*) as count FROM applications WHERE status = 'shortlisted'").get() as any).count;
    const offers = (db.prepare("SELECT COUNT(*) as count FROM applications WHERE status = 'offered'").get() as any).count;

    return res.json({ total_users, total_jobs, total_colleges, total_companies, total_applications, shortlisted, offers });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const listUsers = (req: AuthRequest, res: Response) => {
  try {
    const users = db.prepare('SELECT id, email, full_name, role, is_active FROM users').all();
    return res.json(users);
  } catch (error) {
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const listCompanies = (req: AuthRequest, res: Response) => {
  try {
    const companies = db.prepare(`
      SELECT c.id, c.name, u.email, c.location, c.is_verified as is_approved, c.industry, c.website
      FROM companies c JOIN users u ON c.user_id = u.id
    `).all();
    return res.json(companies);
  } catch (error) {
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const listColleges = (req: AuthRequest, res: Response) => {
  try {
    const colleges = db.prepare(`
      SELECT c.id, c.name, u.email, c.city, c.country, c.is_verified as is_approved,
        (SELECT COUNT(*) FROM students WHERE college_id = c.id) as student_count
      FROM colleges c JOIN users u ON c.user_id = u.id
    `).all() as any[];

    const result = colleges.map(c => ({
      ...c,
      location: [c.city, c.country].filter(Boolean).join(', ') || 'India',
      website: '',
    }));
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const listAllJobs = (req: AuthRequest, res: Response) => {
  try {
    const jobs = db.prepare(`
      SELECT j.id, j.title, c.name as company_name, j.hiring_type, j.is_active, j.created_at,
        (SELECT COUNT(*) FROM applications WHERE job_id = j.id) as applicants_count
      FROM jobs j JOIN companies c ON j.company_id = c.id
    `).all();
    return res.json(jobs);
  } catch (error) {
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const pendingCompanies = (req: AuthRequest, res: Response) => {
  try {
    const companies = db.prepare("SELECT id, name, user_id FROM companies WHERE is_verified = 0").all();
    return res.json(companies);
  } catch (error) {
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const approveCompany = (req: AuthRequest, res: Response) => {
  try {
    const { company_id } = req.params;
    db.prepare('UPDATE companies SET is_verified = 1 WHERE id = ?').run(company_id);
    return res.json({ status: 'ok' });
  } catch (error) {
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const rejectCompany = (req: AuthRequest, res: Response) => {
  try {
    const { company_id } = req.params;
    db.prepare('UPDATE companies SET is_verified = 0 WHERE id = ?').run(company_id);
    return res.json({ status: 'ok' });
  } catch (error) {
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const pendingColleges = (req: AuthRequest, res: Response) => {
  try {
    const colleges = db.prepare("SELECT id, name, user_id FROM colleges WHERE is_verified = 0").all();
    return res.json(colleges);
  } catch (error) {
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const approveCollege = (req: AuthRequest, res: Response) => {
  try {
    const { college_id } = req.params;
    db.prepare('UPDATE colleges SET is_verified = 1 WHERE id = ?').run(college_id);
    return res.json({ status: 'ok' });
  } catch (error) {
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const rejectCollege = (req: AuthRequest, res: Response) => {
  try {
    const { college_id } = req.params;
    db.prepare('UPDATE colleges SET is_verified = 0 WHERE id = ?').run(college_id);
    return res.json({ status: 'ok' });
  } catch (error) {
    return res.status(500).json({ detail: 'Internal server error' });
  }
};
