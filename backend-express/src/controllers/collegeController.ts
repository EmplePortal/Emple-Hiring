import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import db from '../config/db';

export const getProfile = (req: AuthRequest, res: Response) => {
  try {
    const college = db.prepare('SELECT * FROM colleges WHERE user_id = ?').get(req.user!.id) as any;
    
    if (!college) {
      return res.status(404).json({ detail: 'College profile not found' });
    }
    
    return res.json(college);
  } catch (error) {
    console.error('Get college profile error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const updateProfile = (req: AuthRequest, res: Response) => {
  try {
    const { name, address, city, state, country, contact_email } = req.body;
    const now = new Date().toISOString();
    
    const existing = db.prepare('SELECT * FROM colleges WHERE user_id = ?').get(req.user!.id) as any;
    
    if (existing) {
      db.prepare(`
        UPDATE colleges 
        SET name = ?, address = ?, city = ?, state = ?, country = ?, contact_email = ?, updated_at = ?
        WHERE user_id = ?
      `).run(name, address, city, state, country, contact_email, now, req.user!.id);
    } else {
      db.prepare(`
        INSERT INTO colleges (user_id, name, address, city, state, country, contact_email, is_verified, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
      `).run(req.user!.id, name, address, city, state, country, contact_email, now, now);
    }
    
    const college = db.prepare('SELECT * FROM colleges WHERE user_id = ?').get(req.user!.id);
    return res.json(college);
  } catch (error) {
    console.error('Update college profile error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const listStudents = (req: AuthRequest, res: Response) => {
  try {
    const college = db.prepare('SELECT * FROM colleges WHERE user_id = ?').get(req.user!.id) as any;
    
    if (!college) {
      return res.status(404).json({ detail: 'College not found' });
    }
    
    const students = db.prepare(`
      SELECT 
        s.id, s.placement_status, s.is_verified_by_college,
        u.full_name, u.email
      FROM students s
      JOIN users u ON s.user_id = u.id
      WHERE s.college_id = ?
    `).all(college.id) as any[];
    
    const result = students.map(s => ({
      id: s.id,
      full_name: s.full_name,
      email: s.email,
      placement_status: s.placement_status,
      is_verified: s.is_verified_by_college === 1,
    }));
    
    return res.json(result);
  } catch (error) {
    console.error('List students error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const verifyStudent = (req: AuthRequest, res: Response) => {
  try {
    const { student_id } = req.params;
    const college = db.prepare('SELECT * FROM colleges WHERE user_id = ?').get(req.user!.id) as any;
    
    if (!college) {
      return res.status(404).json({ detail: 'College not found' });
    }
    
    const student = db.prepare('SELECT * FROM students WHERE id = ? AND college_id = ?').get(student_id, college.id) as any;
    
    if (!student) {
      return res.status(404).json({ detail: 'Student not found' });
    }
    
    const now = new Date().toISOString();
    db.prepare('UPDATE students SET is_verified_by_college = 1, updated_at = ? WHERE id = ?').run(now, student_id);
    
    const updatedStudent = db.prepare('SELECT * FROM students WHERE id = ?').get(student_id);
    return res.json(updatedStudent);
  } catch (error) {
    console.error('Verify student error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const updateStudentPlacementStatus = (req: AuthRequest, res: Response) => {
  try {
    const { student_id } = req.params;
    const { status } = req.body;
    
    const college = db.prepare('SELECT * FROM colleges WHERE user_id = ?').get(req.user!.id) as any;
    
    if (!college) {
      return res.status(404).json({ detail: 'College not found' });
    }
    
    const student = db.prepare('SELECT * FROM students WHERE id = ? AND college_id = ?').get(student_id, college.id) as any;
    
    if (!student) {
      return res.status(404).json({ detail: 'Student not found' });
    }
    
    const now = new Date().toISOString();
    db.prepare('UPDATE students SET placement_status = ?, updated_at = ? WHERE id = ?').run(status, now, student_id);
    
    const updatedStudent = db.prepare('SELECT * FROM students WHERE id = ?').get(student_id);
    return res.json(updatedStudent);
  } catch (error) {
    console.error('Update student placement status error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const listCollegeJobs = (req: AuthRequest, res: Response) => {
  try {
    const jobs = db.prepare(`
      SELECT 
        j.id, j.title, j.hiring_type, j.application_end_date, j.is_active,
        c.name as company_name,
        (SELECT COUNT(*) FROM applications WHERE job_id = j.id) as applicants_count
      FROM jobs j
      JOIN companies c ON j.company_id = c.id
      WHERE j.is_active = 1
    `).all() as any[];
    
    const result = jobs.map(job => ({
      id: job.id,
      title: job.title,
      company_name: job.company_name,
      hiring_type: job.hiring_type,
      application_end_date: job.application_end_date,
      is_active: job.is_active === 1,
      applicants_count: job.applicants_count,
    }));
    
    return res.json(result);
  } catch (error) {
    console.error('List college jobs error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const listCollegeDrives = (req: AuthRequest, res: Response) => {
  try {
    const college = db.prepare('SELECT * FROM colleges WHERE user_id = ?').get(req.user!.id) as any;
    
    if (!college) {
      return res.status(404).json({ detail: 'College not found' });
    }
    
    const drives = db.prepare(`
      SELECT id, title, status, drive_date
      FROM placement_drives
      WHERE college_id = ?
    `).all(college.id) as any[];
    
    return res.json(drives);
  } catch (error) {
    console.error('List college drives error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const confirmDrive = (req: AuthRequest, res: Response) => {
  try {
    const { drive_id } = req.params;
    const college = db.prepare('SELECT * FROM colleges WHERE user_id = ?').get(req.user!.id) as any;
    
    if (!college) {
      return res.status(404).json({ detail: 'College not found' });
    }
    
    const drive = db.prepare(`
      SELECT pd.*, c.user_id as company_user_id
      FROM placement_drives pd
      JOIN companies c ON pd.company_id = c.id
      WHERE pd.id = ? AND pd.college_id = ?
    `).get(drive_id, college.id) as any;
    
    if (!drive) {
      return res.status(404).json({ detail: 'Drive not found' });
    }
    
    const now = new Date().toISOString();
    db.prepare('UPDATE placement_drives SET status = ? WHERE id = ?').run('confirmed', drive_id);
    
    // Create notification for company
    db.prepare(`
      INSERT INTO notifications (user_id, type, title, message, data, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, 0, ?)
    `).run(
      drive.company_user_id,
      'drive_confirmed',
      'Placement drive confirmed',
      drive.title,
      JSON.stringify({ drive_id: parseInt(drive_id as string) }),
      now
    );
    
    return res.json({ status: 'ok' });
  } catch (error) {
    console.error('Confirm drive error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const schedulePlacementDrive = (req: AuthRequest, res: Response) => {
  try {
    const { job_id, title, description, drive_date } = req.body;
    
    const college = db.prepare('SELECT * FROM colleges WHERE user_id = ?').get(req.user!.id) as any;
    
    if (!college) {
      return res.status(404).json({ detail: 'College not found' });
    }
    
    const job = db.prepare(`
      SELECT j.*, c.user_id as company_user_id, c.name as company_name
      FROM jobs j
      JOIN companies c ON j.company_id = c.id
      WHERE j.id = ?
    `).get(job_id) as any;
    
    if (!job) {
      return res.status(404).json({ detail: 'Job not found' });
    }
    
    const now = new Date().toISOString();
    
    const result = db.prepare(`
      INSERT INTO placement_drives (company_id, college_id, job_id, title, description, drive_date, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 'planned', ?, ?)
    `).run(job.company_id, college.id, job_id, title, description, drive_date, now, now);
    
    const drive = db.prepare('SELECT * FROM placement_drives WHERE id = ?').get(result.lastInsertRowid);
    
    // Notify company
    db.prepare(`
      INSERT INTO notifications (user_id, type, title, message, data, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, 0, ?)
    `).run(
      job.company_user_id,
      'drive_requested',
      'New placement drive request',
      `${college.name} requested a drive for ${job.title}`,
      JSON.stringify({ drive_id: result.lastInsertRowid, college_id: college.id }),
      now
    );
    
    return res.status(201).json(drive);
  } catch (error) {
    console.error('Schedule placement drive error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};
