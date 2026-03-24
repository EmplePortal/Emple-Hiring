import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import db from '../config/db';

// --- Interview Rounds ---

export const createRound = (req: AuthRequest, res: Response) => {
  try {
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    if (!company) return res.status(404).json({ detail: 'Company not found' });

    const { job_id, round_name, round_type, round_order, description, duration_minutes } = req.body;
    const job = db.prepare('SELECT * FROM jobs WHERE id = ? AND company_id = ?').get(job_id, company.id);
    if (!job) return res.status(404).json({ detail: 'Job not found' });

    const now = new Date().toISOString();
    const result = db.prepare(`
      INSERT INTO interview_rounds (job_id, round_name, round_type, round_order, description, duration_minutes, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
    `).run(job_id, round_name, round_type, round_order ?? 1, description, duration_minutes ?? 60, now, now);

    const round = db.prepare('SELECT * FROM interview_rounds WHERE id = ?').get(result.lastInsertRowid);
    return res.status(201).json(round);
  } catch (error) {
    console.error('Create round error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const getRoundsByJob = (req: AuthRequest, res: Response) => {
  try {
    const { job_id } = req.params;
    const rounds = db.prepare(`
      SELECT * FROM interview_rounds WHERE job_id = ? AND is_active = 1 ORDER BY round_order
    `).all(job_id);
    return res.json(rounds);
  } catch (error) {
    console.error('Get rounds error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const updateRound = (req: AuthRequest, res: Response) => {
  try {
    const { round_id } = req.params;
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    if (!company) return res.status(404).json({ detail: 'Company not found' });

    const round = db.prepare(`
      SELECT ir.* FROM interview_rounds ir
      JOIN jobs j ON ir.job_id = j.id
      WHERE ir.id = ? AND j.company_id = ?
    `).get(round_id, company.id);
    if (!round) return res.status(404).json({ detail: 'Interview round not found' });

    const { round_name, round_type, round_order, description, duration_minutes } = req.body;
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE interview_rounds SET round_name = ?, round_type = ?, round_order = ?, description = ?, duration_minutes = ?, updated_at = ?
      WHERE id = ?
    `).run(round_name, round_type, round_order, description, duration_minutes, now, round_id);

    return res.json(db.prepare('SELECT * FROM interview_rounds WHERE id = ?').get(round_id));
  } catch (error) {
    console.error('Update round error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const deleteRound = (req: AuthRequest, res: Response) => {
  try {
    const { round_id } = req.params;
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    if (!company) return res.status(404).json({ detail: 'Company not found' });

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE interview_rounds SET is_active = 0, updated_at = ?
      WHERE id = ? AND job_id IN (SELECT id FROM jobs WHERE company_id = ?)
    `).run(now, round_id, company.id);

    return res.status(204).send();
  } catch (error) {
    console.error('Delete round error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

// --- Interviews ---

export const scheduleInterview = (req: AuthRequest, res: Response) => {
  try {
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    if (!company) return res.status(404).json({ detail: 'Company not found' });

    const { application_id, round_id, scheduled_at, duration_minutes, mode, meeting_link, location, notes, interviewers } = req.body;

    const application = db.prepare(`
      SELECT a.* FROM applications a JOIN jobs j ON a.job_id = j.id
      WHERE a.id = ? AND j.company_id = ?
    `).get(application_id, company.id);
    if (!application) return res.status(404).json({ detail: 'Application not found' });

    const now = new Date().toISOString();
    const result = db.prepare(`
      INSERT INTO interviews (application_id, round_id, scheduled_at, duration_minutes, mode, meeting_link, location, notes, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?)
    `).run(application_id, round_id, scheduled_at, duration_minutes ?? 60, mode, meeting_link, location, notes, now, now);

    const interviewId = result.lastInsertRowid;

    // Assign interviewers
    if (interviewers && Array.isArray(interviewers)) {
      for (const iv of interviewers) {
        db.prepare(`
          INSERT INTO interview_assignments (interview_id, interviewer_user_id, interviewer_name, interviewer_email, interviewer_designation, is_primary, assigned_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(interviewId, iv.interviewer_user_id, iv.interviewer_name, iv.interviewer_email, iv.interviewer_designation ?? null, iv.is_primary ? 1 : 0, now);
      }
    }

    const interview = db.prepare('SELECT * FROM interviews WHERE id = ?').get(interviewId);
    return res.status(201).json(interview);
  } catch (error) {
    console.error('Schedule interview error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const listInterviews = (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.query;
    let query: string;
    let params: any[];

    if (req.user!.role === 'company') {
      const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
      if (!company) return res.json([]);
      query = `
        SELECT i.*, a.job_id, j.title as job_title, j.company_id,
          u.full_name as student_name, u.email as student_email,
          ir.round_name
        FROM interviews i
        JOIN applications a ON i.application_id = a.id
        JOIN jobs j ON a.job_id = j.id
        JOIN students s ON a.student_id = s.id
        JOIN users u ON s.user_id = u.id
        JOIN interview_rounds ir ON i.round_id = ir.id
        WHERE j.company_id = ?
        ${status ? 'AND i.status = ?' : ''}
        ORDER BY i.scheduled_at DESC
      `;
      params = status ? [company.id, status] : [company.id];
    } else if (req.user!.role === 'student') {
      const student = db.prepare('SELECT * FROM students WHERE user_id = ?').get(req.user!.id) as any;
      if (!student) return res.json([]);
      query = `
        SELECT i.*, j.title as job_title, ir.round_name
        FROM interviews i
        JOIN applications a ON i.application_id = a.id
        JOIN jobs j ON a.job_id = j.id
        JOIN interview_rounds ir ON i.round_id = ir.id
        WHERE a.student_id = ?
        ${status ? 'AND i.status = ?' : ''}
        ORDER BY i.scheduled_at DESC
      `;
      params = status ? [student.id, status] : [student.id];
    } else if (req.user!.role === 'college') {
      const college = db.prepare('SELECT * FROM colleges WHERE user_id = ?').get(req.user!.id) as any;
      if (!college) return res.json([]);
      query = `
        SELECT i.*, j.title as job_title, ir.round_name,
          u.full_name as student_name, u.email as student_email
        FROM interviews i
        JOIN applications a ON i.application_id = a.id
        JOIN jobs j ON a.job_id = j.id
        JOIN students s ON a.student_id = s.id
        JOIN users u ON s.user_id = u.id
        JOIN interview_rounds ir ON i.round_id = ir.id
        WHERE s.college_id = ?
        ${status ? 'AND i.status = ?' : ''}
        ORDER BY i.scheduled_at DESC
      `;
      params = status ? [college.id, status] : [college.id];
    } else {
      query = `SELECT i.* FROM interviews i ${status ? 'WHERE i.status = ?' : ''} ORDER BY i.scheduled_at DESC`;
      params = status ? [status] : [];
    }

    const interviews = db.prepare(query).all(...params);
    return res.json(interviews);
  } catch (error) {
    console.error('List interviews error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const getInterview = (req: AuthRequest, res: Response) => {
  try {
    const { interview_id } = req.params;
    const interview = db.prepare(`
      SELECT i.*, j.title as job_title, ir.round_name,
        u.full_name as student_name, u.email as student_email
      FROM interviews i
      JOIN applications a ON i.application_id = a.id
      JOIN jobs j ON a.job_id = j.id
      JOIN students s ON a.student_id = s.id
      JOIN users u ON s.user_id = u.id
      JOIN interview_rounds ir ON i.round_id = ir.id
      WHERE i.id = ?
    `).get(interview_id);
    if (!interview) return res.status(404).json({ detail: 'Interview not found' });
    return res.json(interview);
  } catch (error) {
    console.error('Get interview error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const disableInterview = (req: AuthRequest, res: Response) => {
  try {
    const { interview_id } = req.params;
    const now = new Date().toISOString();
    const interview = db.prepare('SELECT * FROM interviews WHERE id = ?').get(interview_id);
    if (!interview) return res.status(404).json({ detail: 'Interview not found' });
    db.prepare('UPDATE interviews SET status = ?, updated_at = ? WHERE id = ?').run('cancelled', now, interview_id);
    return res.json(db.prepare('SELECT * FROM interviews WHERE id = ?').get(interview_id));
  } catch (error) {
    console.error('Disable interview error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};


export const updateInterview = (req: AuthRequest, res: Response) => {
  try {
    const { interview_id } = req.params;
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    if (!company) return res.status(404).json({ detail: 'Company not found' });

    const { scheduled_at, duration_minutes, mode, meeting_link, location, notes, status } = req.body;
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE interviews SET scheduled_at = ?, duration_minutes = ?, mode = ?, meeting_link = ?, location = ?, notes = ?, status = ?, updated_at = ?
      WHERE id = ?
    `).run(scheduled_at, duration_minutes, mode, meeting_link, location, notes, status, now, interview_id);

    return res.json(db.prepare('SELECT * FROM interviews WHERE id = ?').get(interview_id));
  } catch (error) {
    console.error('Update interview error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const delegateInterview = (req: AuthRequest, res: Response) => {
  try {
    const { interview_id } = req.params;
    const { new_interviewer_user_id, new_interviewer_name, new_interviewer_email, new_interviewer_designation, remove_current_interviewer } = req.body;
    const now = new Date().toISOString();

    if (remove_current_interviewer) {
      db.prepare('DELETE FROM interview_assignments WHERE interview_id = ?').run(interview_id);
    }

    db.prepare(`
      INSERT INTO interview_assignments (interview_id, interviewer_user_id, interviewer_name, interviewer_email, interviewer_designation, is_primary, assigned_at)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `).run(interview_id, new_interviewer_user_id, new_interviewer_name, new_interviewer_email, new_interviewer_designation ?? null, now);

    return res.json(db.prepare('SELECT * FROM interviews WHERE id = ?').get(interview_id));
  } catch (error) {
    console.error('Delegate interview error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

// --- Evaluations ---

export const submitEvaluation = (req: AuthRequest, res: Response) => {
  try {
    const { interview_id, technical_skills, communication, problem_solving, cultural_fit, overall_rating, strengths, weaknesses, comments, decision } = req.body;
    const now = new Date().toISOString();

    const result = db.prepare(`
      INSERT INTO interview_evaluations (interview_id, interviewer_user_id, technical_skills, communication, problem_solving, cultural_fit, overall_rating, strengths, weaknesses, comments, decision, evaluated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(interview_id, req.user!.id, technical_skills, communication, problem_solving, cultural_fit, overall_rating, strengths, weaknesses, comments, decision, now);

    db.prepare('UPDATE interviews SET status = ?, updated_at = ? WHERE id = ?').run('completed', now, interview_id);

    return res.status(201).json(db.prepare('SELECT * FROM interview_evaluations WHERE id = ?').get(result.lastInsertRowid));
  } catch (error) {
    console.error('Submit evaluation error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const getEvaluations = (req: AuthRequest, res: Response) => {
  try {
    const { interview_id } = req.params;
    const evaluations = db.prepare(`
      SELECT ie.*, u.full_name as interviewer_name
      FROM interview_evaluations ie
      JOIN users u ON ie.interviewer_user_id = u.id
      WHERE ie.interview_id = ?
    `).all(interview_id);
    return res.json(evaluations);
  } catch (error) {
    console.error('Get evaluations error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

// --- Recordings ---

export const uploadRecording = (req: AuthRequest, res: Response) => {
  try {
    const { interview_id, recording_url, recording_duration_seconds, file_size_bytes, storage_provider, meta_data } = req.body;
    const now = new Date().toISOString();

    const result = db.prepare(`
      INSERT INTO interview_recordings (interview_id, recording_url, recording_duration_seconds, file_size_bytes, storage_provider, meta_data, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(interview_id, recording_url, recording_duration_seconds ?? 0, file_size_bytes ?? 0, storage_provider, meta_data ? JSON.stringify(meta_data) : null, now);

    return res.status(201).json(db.prepare('SELECT * FROM interview_recordings WHERE id = ?').get(result.lastInsertRowid));
  } catch (error) {
    console.error('Upload recording error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const getRecordings = (req: AuthRequest, res: Response) => {
  try {
    const { interview_id } = req.params;
    const recordings = db.prepare('SELECT * FROM interview_recordings WHERE interview_id = ?').all(interview_id);
    return res.json(recordings);
  } catch (error) {
    console.error('Get recordings error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

// --- Dashboard & Analytics ---

export const getDashboardStats = (req: AuthRequest, res: Response) => {
  try {
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    if (!company) return res.status(404).json({ detail: 'Company not found' });

    const now = new Date().toISOString();

    const upcoming = (db.prepare(`
      SELECT COUNT(*) as count FROM interviews i
      JOIN applications a ON i.application_id = a.id
      JOIN jobs j ON a.job_id = j.id
      WHERE j.company_id = ? AND i.status = 'scheduled' AND i.scheduled_at > ?
    `).get(company.id, now) as any).count;

    const completed = (db.prepare(`
      SELECT COUNT(*) as count FROM interviews i
      JOIN applications a ON i.application_id = a.id
      JOIN jobs j ON a.job_id = j.id
      WHERE j.company_id = ? AND i.status = 'completed'
    `).get(company.id) as any).count;

    const pending_evaluations = (db.prepare(`
      SELECT COUNT(*) as count FROM interviews i
      JOIN applications a ON i.application_id = a.id
      JOIN jobs j ON a.job_id = j.id
      LEFT JOIN interview_evaluations ie ON i.id = ie.interview_id
      WHERE j.company_id = ? AND i.status = 'completed' AND ie.id IS NULL
    `).get(company.id) as any).count;

    const total_candidates = (db.prepare(`
      SELECT COUNT(DISTINCT a.student_id) as count FROM interviews i
      JOIN applications a ON i.application_id = a.id
      JOIN jobs j ON a.job_id = j.id
      WHERE j.company_id = ?
    `).get(company.id) as any).count;

    return res.json({ upcoming_interviews: upcoming, completed_interviews: completed, pending_evaluations, total_candidates });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const getCandidatesInfo = (req: AuthRequest, res: Response) => {
  try {
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    if (!company) return res.status(404).json({ detail: 'Company not found' });

    const rows = db.prepare(`
      SELECT
        i.id as interview_id, s.id as student_id,
        u.full_name as student_name, u.email as student_email,
        j.title as job_title, ir.round_name as current_round,
        i.status as interview_status, i.scheduled_at,
        ie.overall_rating
      FROM interviews i
      JOIN applications a ON i.application_id = a.id
      JOIN jobs j ON a.job_id = j.id
      JOIN students s ON a.student_id = s.id
      JOIN users u ON s.user_id = u.id
      JOIN interview_rounds ir ON i.round_id = ir.id
      LEFT JOIN interview_evaluations ie ON i.id = ie.interview_id
      WHERE j.company_id = ?
      ORDER BY i.scheduled_at DESC
    `).all(company.id);

    return res.json(rows);
  } catch (error) {
    console.error('Candidates info error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const getAnalytics = (req: AuthRequest, res: Response) => {
  try {
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    if (!company) return res.status(404).json({ detail: 'Company not found' });

    const byStatus = db.prepare(`
      SELECT i.status, COUNT(*) as count FROM interviews i
      JOIN applications a ON i.application_id = a.id
      JOIN jobs j ON a.job_id = j.id
      WHERE j.company_id = ? GROUP BY i.status
    `).all(company.id);

    const avgRating = (db.prepare(`
      SELECT AVG(ie.overall_rating) as avg FROM interview_evaluations ie
      JOIN interviews i ON ie.interview_id = i.id
      JOIN applications a ON i.application_id = a.id
      JOIN jobs j ON a.job_id = j.id
      WHERE j.company_id = ?
    `).get(company.id) as any)?.avg ?? 0;

    return res.json({ interviews_by_status: byStatus, average_rating: avgRating });
  } catch (error) {
    console.error('Analytics error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};
