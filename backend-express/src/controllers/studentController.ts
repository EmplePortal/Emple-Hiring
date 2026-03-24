import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import db from '../config/db';
import path from 'path';
import fs from 'fs';

export const getProfile = (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const user = db.prepare('SELECT id, email, full_name, role FROM users WHERE id = ?').get(userId) as any;
    let student = db.prepare('SELECT * FROM students WHERE user_id = ?').get(userId) as any;

    if (!student) {
      const now = new Date().toISOString().replace('T', ' ').replace('Z', '');
      const result = db.prepare('INSERT INTO students (user_id, created_at, updated_at) VALUES (?, ?, ?)').run(userId, now, now);
      student = db.prepare('SELECT * FROM students WHERE id = ?').get(result.lastInsertRowid);
    }

    return res.json({
      ...student,
      full_name: user.full_name,
      email: user.email,
    });
  } catch (error) {
    console.error('Get profile error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const uploadPhoto = (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ detail: 'No file uploaded' });
    }

    const userId = req.user?.id;
    const uploadDir = 'static/profile_photos';
    const safeFilename = req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '');
    const filename = `${userId}_${Date.now()}_${safeFilename}`;
    const filePath = path.join(uploadDir, filename);

    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    fs.writeFileSync(filePath, req.file.buffer);

    const url = `/${uploadDir}/${filename}`;
    db.prepare('UPDATE students SET profile_photo = ? WHERE user_id = ?').run(url, userId);

    return res.json({ url });
  } catch (error) {
    console.error('Upload photo error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const updateProfile = (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const payload = req.body;

    const student = db.prepare('SELECT id FROM students WHERE user_id = ?').get(userId) as any;
    if (!student) {
      return res.status(404).json({ detail: 'Student profile not found' });
    }

    // Whitelist of columns that are safe to update directly
    const ALLOWED_COLUMNS = new Set([
      'phone', 'address', 'dob', 'gender', 'nationality',
      'pan_card', 'aadhar_card', 'linkedin_url', 'github_url', 'portfolio_url',
      'enrollment_number', 'current_year', 'degree', 'branch', 'cgpa',
      'skills', 'profile_data', 'guardian_name', 'guardian_phone', 'guardian_relation',
    ]);

    const fields = Object.keys(payload).filter(key => ALLOWED_COLUMNS.has(key));

    if (fields.length > 0) {
      const setClause = fields.map(field => `${field} = ?`).join(', ');
      const values = fields.map(field => {
        const val = payload[field];
        return typeof val === 'object' && val !== null ? JSON.stringify(val) : val;
      });
      values.push(userId);
      db.prepare(`UPDATE students SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?`).run(...values);
    }

    if (payload.full_name) {
      db.prepare('UPDATE users SET full_name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(payload.full_name, userId);
    }

    const updatedStudent = db.prepare('SELECT * FROM students WHERE user_id = ?').get(userId) as any;
    const user = db.prepare('SELECT email, full_name FROM users WHERE id = ?').get(userId) as any;

    return res.json({
      ...updatedStudent,
      full_name: user.full_name,
      email: user.email,
    });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const uploadDocument = (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ detail: 'No file uploaded' });
    }

    const userId = req.user?.id;
    const uploadDir = 'static/documents';
    const safeFilename = req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '');
    const filename = `${userId}_${Date.now()}_${safeFilename}`;
    const filePath = path.join(uploadDir, filename);

    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    fs.writeFileSync(filePath, req.file.buffer);

    const url = `/${uploadDir}/${filename}`;
    return res.json({ url, filename: req.file.originalname });
  } catch (error) {
    console.error('Upload document error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const listJobsForStudent = (req: AuthRequest, res: Response) => {
  try {
    const { hiring_type } = req.query;
    
    let query = 'SELECT * FROM jobs WHERE is_active = 1';
    const params: any[] = [];
    
    if (hiring_type) {
      query += ' AND hiring_type = ?';
      params.push(hiring_type);
    }
    
    const jobs = db.prepare(query).all(...params);
    return res.json(jobs);
  } catch (error) {
    console.error('List jobs for student error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const listStudentApplications = (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const student = db.prepare('SELECT * FROM students WHERE user_id = ?').get(userId) as any;
    
    if (!student) {
      return res.status(404).json({ detail: 'Student profile not found' });
    }
    
    const applications = db.prepare(`
      SELECT 
        a.id, a.job_id, a.status, a.applied_at, a.assessment_id,
        j.title as job_title,
        c.name as company_name
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN companies c ON j.company_id = c.id
      WHERE a.student_id = ?
    `).all(student.id) as any[];
    
    const result = applications.map(app => {
      let assessment_info = null;
      
      if (app.assessment_id) {
        const latestAttempt = db.prepare(`
          SELECT id, status
          FROM assessment_attempts
          WHERE application_id = ? AND assessment_id = ?
          ORDER BY created_at DESC
          LIMIT 1
        `).get(app.id, app.assessment_id) as any;
        
        const assessment = db.prepare('SELECT title FROM assessments WHERE id = ?').get(app.assessment_id) as any;
        
        assessment_info = {
          id: app.assessment_id,
          title: assessment?.title || 'Assessment',
          status: latestAttempt?.status || 'not_started',
          attempt_id: latestAttempt?.id || null,
        };
      }
      
      return {
        id: app.id,
        job: {
          id: app.job_id,
          title: app.job_title,
          company_name: app.company_name,
        },
        status: app.status,
        assessment: assessment_info,
        applied_at: app.applied_at,
        created_at: app.applied_at,
      };
    });
    
    return res.json(result);
  } catch (error) {
    console.error('List student applications error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

// --- Multi-resume helpers ---
function getResumes(userId: any): any[] {
  const student = db.prepare('SELECT resume_url FROM students WHERE user_id = ?').get(userId) as any;
  if (!student) return [];
  try {
    const parsed = JSON.parse(student.resume_url || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    // Legacy single resume_url string — migrate on the fly
    if (student.resume_url) {
      return [{ id: '1', name: 'Resume.pdf', url: student.resume_url, uploaded_at: new Date().toISOString() }];
    }
    return [];
  }
}

function saveResumes(userId: any, resumes: any[]) {
  db.prepare('UPDATE students SET resume_url = ? WHERE user_id = ?').run(JSON.stringify(resumes), userId);
}

export const listResumes = (req: AuthRequest, res: Response) => {
  try {
    return res.json(getResumes(req.user!.id));
  } catch (error) {
    console.error('List resumes error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const uploadResume = (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) return res.status(400).json({ detail: 'No file uploaded' });
    if (!req.file.originalname.toLowerCase().endsWith('.pdf')) {
      return res.status(400).json({ detail: 'Only PDF files are allowed' });
    }

    const userId = req.user!.id;
    const resumes = getResumes(userId);

    if (resumes.length >= 3) {
      return res.status(400).json({ detail: 'Maximum 3 resumes allowed. Delete one to upload a new one.' });
    }

    const uploadDir = 'static/resumes';
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

    const id = require('crypto').randomUUID().replace(/-/g, '').slice(0, 12);
    const safeOriginal = req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '');
    const filename = `${userId}_${id}_${safeOriginal}`;
    fs.writeFileSync(path.join(uploadDir, filename), req.file.buffer);

    const newResume = {
      id,
      name: req.file.originalname,
      url: `/${uploadDir}/${filename}`,
      uploaded_at: new Date().toISOString(),
    };

    resumes.push(newResume);
    saveResumes(userId, resumes);

    return res.status(201).json(newResume);
  } catch (error) {
    console.error('Upload resume error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const deleteResume = (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { resume_id } = req.params;
    const resumes = getResumes(userId);
    const target = resumes.find(r => r.id === resume_id);
    if (!target) return res.status(404).json({ detail: 'Resume not found' });

    // Delete file from disk
    const filePath = path.join(target.url.replace(/^\//, ''));
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    saveResumes(userId, resumes.filter(r => r.id !== resume_id));
    return res.json({ status: 'ok' });
  } catch (error) {
    console.error('Delete resume error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};
