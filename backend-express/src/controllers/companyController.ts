import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import db from '../config/db';

export const getProfile = (req: AuthRequest, res: Response) => {
  try {
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    
    if (!company) {
      return res.status(404).json({ detail: 'Company profile not found' });
    }
    
    return res.json(company);
  } catch (error) {
    console.error('Get company profile error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const updateProfile = (req: AuthRequest, res: Response) => {
  try {
    const { name, description, industry, location, website } = req.body;
    const now = new Date().toISOString();
    
    const existing = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    
    if (existing) {
      db.prepare(`
        UPDATE companies 
        SET name = ?, description = ?, industry = ?, location = ?, website = ?, updated_at = ?
        WHERE user_id = ?
      `).run(name, description, industry, location, website, now, req.user!.id);
    } else {
      db.prepare(`
        INSERT INTO companies (user_id, name, description, industry, location, website, is_verified, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
      `).run(req.user!.id, name, description, industry, location, website, now, now);
    }
    
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id);
    return res.json(company);
  } catch (error) {
    console.error('Update company profile error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const listCompanyJobs = (req: AuthRequest, res: Response) => {
  try {
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    
    if (!company) {
      return res.status(404).json({ detail: 'Company not found' });
    }
    
    const jobs = db.prepare(`
      SELECT j.*, 
        (SELECT COUNT(*) FROM applications WHERE job_id = j.id) as applicants_count
      FROM jobs j
      WHERE j.company_id = ?
    `).all(company.id) as any[];
    
    const result = jobs.map(job => ({
      id: job.id,
      title: job.title,
      description: job.description,
      requirements: job.requirements,
      min_qualification: job.min_qualification,
      hiring_type: job.hiring_type,
      type: job.hiring_type,
      application_start_date: job.application_start_date,
      application_end_date: job.application_end_date,
      deadline: job.application_end_date,
      is_active: job.is_active === 1,
      status: job.is_active === 1 ? 'open' : 'closed',
      applicants_count: job.applicants_count,
    }));
    
    return res.json(result);
  } catch (error) {
    console.error('List company jobs error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const createCompanyJob = (req: AuthRequest, res: Response) => {
  try {
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    
    if (!company) {
      return res.status(404).json({ detail: 'Company not found' });
    }
    
    if (!company.is_verified) {
      return res.status(403).json({ detail: 'Company is not verified' });
    }
    
    const {
      title, description, location, salary_range, requirements,
      min_qualification, preferred_qualification, eligibility_criteria,
      hiring_type, application_start_date, application_end_date, assessment_id
    } = req.body;
    
    const now = new Date().toISOString();
    
    const result = db.prepare(`
      INSERT INTO jobs (
        company_id, title, description, location, salary_range, requirements,
        min_qualification, preferred_qualification, eligibility_criteria,
        hiring_type, application_start_date, application_end_date, assessment_id,
        is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `).run(
      company.id, title, description, location, salary_range, requirements,
      min_qualification, preferred_qualification, eligibility_criteria,
      hiring_type, application_start_date, application_end_date, assessment_id,
      now, now
    );
    
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(result.lastInsertRowid);
    return res.status(201).json(job);
  } catch (error) {
    console.error('Create company job error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const updateCompanyJob = (req: AuthRequest, res: Response) => {
  try {
    const { job_id } = req.params;
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    
    if (!company) {
      return res.status(404).json({ detail: 'Company not found' });
    }
    
    const job = db.prepare('SELECT * FROM jobs WHERE id = ? AND company_id = ?').get(job_id, company.id) as any;
    
    if (!job) {
      return res.status(404).json({ detail: 'Job not found' });
    }
    
    const {
      title, description, location, salary_range, requirements,
      min_qualification, preferred_qualification, eligibility_criteria,
      hiring_type, application_start_date, application_end_date, assessment_id
    } = req.body;
    
    const now = new Date().toISOString();
    
    db.prepare(`
      UPDATE jobs SET
        title = ?, description = ?, location = ?, salary_range = ?, requirements = ?,
        min_qualification = ?, preferred_qualification = ?, eligibility_criteria = ?,
        hiring_type = ?, application_start_date = ?, application_end_date = ?, assessment_id = ?,
        updated_at = ?
      WHERE id = ?
    `).run(
      title, description, location, salary_range, requirements,
      min_qualification, preferred_qualification, eligibility_criteria,
      hiring_type, application_start_date, application_end_date, assessment_id,
      now, job_id
    );
    
    const updatedJob = db.prepare('SELECT * FROM jobs WHERE id = ?').get(job_id);
    return res.json(updatedJob);
  } catch (error) {
    console.error('Update company job error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const getCompanyJob = (req: AuthRequest, res: Response) => {
  try {
    const { job_id } = req.params;
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    
    if (!company) {
      return res.status(404).json({ detail: 'Company not found' });
    }
    
    const job = db.prepare('SELECT * FROM jobs WHERE id = ? AND company_id = ?').get(job_id, company.id);
    
    if (!job) {
      return res.status(404).json({ detail: 'Job not found' });
    }
    
    return res.json(job);
  } catch (error) {
    console.error('Get company job error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const listAllApplicants = (req: AuthRequest, res: Response) => {
  try {
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    
    if (!company) {
      return res.status(404).json({ detail: 'Company not found' });
    }
    
    const applications = db.prepare(`
      SELECT 
        a.id, a.job_id, a.status, a.applied_at, a.assessment_id,
        s.id as student_id, s.phone, s.resume_url,
        u.full_name, u.email,
        c.name as college_name,
        j.title as job_title
      FROM applications a
      JOIN students s ON a.student_id = s.id
      JOIN users u ON s.user_id = u.id
      LEFT JOIN colleges c ON s.college_id = c.id
      JOIN jobs j ON a.job_id = j.id
      WHERE j.company_id = ?
    `).all(company.id) as any[];
    
    const result = applications.map(app => ({
      id: app.id,
      job_id: app.job_id,
      full_name: app.full_name,
      email: app.email,
      phone: app.phone || '',
      college_name: app.college_name || 'N/A',
      job_title: app.job_title,
      status: app.status,
      applied_at: app.applied_at,
      resume_url: app.resume_url || '',
      current_round: null,
      assessment_result: null,
      active_assessment_id: app.assessment_id,
    }));
    
    return res.json(result);
  } catch (error) {
    console.error('List all applicants error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const updateApplicationStatus = (req: AuthRequest, res: Response) => {
  try {
    const { application_id } = req.params;
    const { status } = req.body;
    
    if (!status) {
      return res.status(400).json({ detail: 'Status is required' });
    }
    
    const application = db.prepare(`
      SELECT a.* FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN companies c ON j.company_id = c.id
      WHERE a.id = ? AND c.user_id = ?
    `).get(application_id, req.user!.id) as any;
    
    if (!application) {
      return res.status(404).json({ detail: 'Application not found' });
    }
    
    const now = new Date().toISOString();
    db.prepare('UPDATE applications SET status = ?, updated_at = ? WHERE id = ?').run(status, now, application_id);
    
    return res.json({ status: 'ok' });
  } catch (error) {
    console.error('Update application status error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const assignAssessment = (req: AuthRequest, res: Response) => {
  try {
    const { application_id } = req.params;
    const { assessment_id } = req.body;
    
    if (!assessment_id) {
      return res.status(400).json({ detail: 'Assessment ID is required' });
    }
    
    const application = db.prepare(`
      SELECT a.*, s.user_id as student_user_id, j.title as job_title
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN companies c ON j.company_id = c.id
      JOIN students s ON a.student_id = s.id
      WHERE a.id = ? AND c.user_id = ?
    `).get(application_id, req.user!.id) as any;
    
    if (!application) {
      return res.status(404).json({ detail: 'Application not found' });
    }
    
    const now = new Date().toISOString();
    
    // Terminate any in-progress attempts
    db.prepare(`
      UPDATE assessment_attempts 
      SET status = 'terminated', is_submitted = 1
      WHERE application_id = ? AND status = 'in_progress'
    `).run(application_id);
    
    // Update application
    db.prepare(`
      UPDATE applications 
      SET assessment_id = ?, status = 'assessment_pending', updated_at = ?
      WHERE id = ?
    `).run(assessment_id, now, application_id);
    
    // Create notification
    db.prepare(`
      INSERT INTO notifications (user_id, type, title, message, data, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, 0, ?)
    `).run(
      application.student_user_id,
      'assessment_scheduled',
      'Assessment Scheduled',
      `An assessment has been scheduled for your application to ${application.job_title}`,
      JSON.stringify({ application_id: parseInt(application_id as string), assessment_id }),
      now
    );
    
    return res.json({ status: 'ok' });
  } catch (error) {
    console.error('Assign assessment error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const listJobApplications = (req: AuthRequest, res: Response) => {
  try {
    const { job_id } = req.params;
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    
    if (!company) {
      return res.status(404).json({ detail: 'Company not found' });
    }
    
    const job = db.prepare('SELECT * FROM jobs WHERE id = ? AND company_id = ?').get(job_id, company.id);
    
    if (!job) {
      return res.status(404).json({ detail: 'Job not found' });
    }
    
    const applications = db.prepare(`
      SELECT 
        a.id, a.student_id, a.status, a.applied_at, a.assessment_id,
        u.full_name, u.email,
        s.phone, s.resume_url,
        c.name as college_name
      FROM applications a
      JOIN students s ON a.student_id = s.id
      JOIN users u ON s.user_id = u.id
      LEFT JOIN colleges c ON s.college_id = c.id
      WHERE a.job_id = ?
    `).all(job_id) as any[];
    
    const result = applications.map(app => {
      let assessment_result = null;
      if (app.assessment_id) {
        const attempt = db.prepare(`
          SELECT aa.status, ar.total_score as score, ar.percentage
          FROM assessment_attempts aa
          LEFT JOIN assessment_results ar ON aa.id = ar.attempt_id
          WHERE aa.application_id = ? AND aa.assessment_id = ?
          ORDER BY aa.created_at DESC LIMIT 1
        `).get(app.id, app.assessment_id) as any;
        if (attempt) {
          assessment_result = {
            score: attempt.score ?? null,
            percentage: attempt.percentage ?? null,
            status: attempt.status,
          };
        }
      }
      return {
        id: app.id,
        student_id: app.student_id,
        full_name: app.full_name,
        email: app.email,
        phone: app.phone || '',
        college_name: app.college_name || 'N/A',
        status: app.status,
        applied_at: app.applied_at,
        resume_url: app.resume_url || '',
        current_round: null,
        assessment_result,
        active_assessment_id: app.assessment_id || null,
      };
    });
    
    return res.json(result);
  } catch (error) {
    console.error('List job applications error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const shortlistApplication = (req: AuthRequest, res: Response) => {
  try {
    const { application_id } = req.params;
    
    const application = db.prepare(`
      SELECT a.*, s.user_id as student_user_id
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN companies c ON j.company_id = c.id
      JOIN students s ON a.student_id = s.id
      WHERE a.id = ? AND c.user_id = ?
    `).get(application_id, req.user!.id) as any;
    
    if (!application) {
      return res.status(404).json({ detail: 'Application not found' });
    }
    
    const now = new Date().toISOString();
    db.prepare('UPDATE applications SET status = ?, updated_at = ? WHERE id = ?').run('shortlisted', now, application_id);
    
    db.prepare(`
      INSERT INTO notifications (user_id, type, title, message, data, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, 0, ?)
    `).run(
      application.student_user_id,
      'application_status',
      'Application shortlisted',
      'Your application has been shortlisted',
      JSON.stringify({ application_id: parseInt(application_id as string), status: 'shortlisted' }),
      now
    );
    
    return res.json({ status: 'ok' });
  } catch (error) {
    console.error('Shortlist application error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const rejectApplication = (req: AuthRequest, res: Response) => {
  try {
    const { application_id } = req.params;
    
    const application = db.prepare(`
      SELECT a.*, s.user_id as student_user_id
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN companies c ON j.company_id = c.id
      JOIN students s ON a.student_id = s.id
      WHERE a.id = ? AND c.user_id = ?
    `).get(application_id, req.user!.id) as any;
    
    if (!application) {
      return res.status(404).json({ detail: 'Application not found' });
    }
    
    const now = new Date().toISOString();
    db.prepare('UPDATE applications SET status = ?, updated_at = ? WHERE id = ?').run('rejected', now, application_id);
    
    db.prepare(`
      INSERT INTO notifications (user_id, type, title, message, data, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, 0, ?)
    `).run(
      application.student_user_id,
      'application_status',
      'Application rejected',
      'Your application has been rejected',
      JSON.stringify({ application_id: parseInt(application_id as string), status: 'rejected' }),
      now
    );
    
    return res.json({ status: 'ok' });
  } catch (error) {
    console.error('Reject application error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const offerApplication = (req: AuthRequest, res: Response) => {
  try {
    const { application_id } = req.params;
    
    const application = db.prepare(`
      SELECT a.*, s.user_id as student_user_id
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN companies c ON j.company_id = c.id
      JOIN students s ON a.student_id = s.id
      WHERE a.id = ? AND c.user_id = ?
    `).get(application_id, req.user!.id) as any;
    
    if (!application) {
      return res.status(404).json({ detail: 'Application not found' });
    }
    
    const now = new Date().toISOString();
    db.prepare('UPDATE applications SET status = ?, updated_at = ? WHERE id = ?').run('offered', now, application_id);
    
    db.prepare(`
      INSERT INTO notifications (user_id, type, title, message, data, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, 0, ?)
    `).run(
      application.student_user_id,
      'application_status',
      'Offer received',
      'You have received an offer',
      JSON.stringify({ application_id: parseInt(application_id as string), status: 'offered' }),
      now
    );
    
    return res.json({ status: 'ok' });
  } catch (error) {
    console.error('Offer application error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

// Helper: build CSV from rows
function buildCsv(rows: any[]): string {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map(h => {
      const val = row[h] ?? '';
      return `"${String(val).replace(/"/g, '""')}"`;
    }).join(','));
  }
  return lines.join('\n');
}

export const exportJobApplicants = (req: AuthRequest, res: Response) => {
  try {
    const { job_id } = req.params;
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    if (!company) return res.status(404).json({ detail: 'Company not found' });

    const job = db.prepare('SELECT * FROM jobs WHERE id = ? AND company_id = ?').get(job_id, company.id) as any;
    if (!job) return res.status(404).json({ detail: 'Job not found' });

    const rows = db.prepare(`
      SELECT 
        u.full_name as "Full Name", u.email as "Email",
        s.phone as "Phone", c.name as "College",
        a.status as "Status", a.applied_at as "Applied At"
      FROM applications a
      JOIN students s ON a.student_id = s.id
      JOIN users u ON s.user_id = u.id
      LEFT JOIN colleges c ON s.college_id = c.id
      WHERE a.job_id = ?
      ORDER BY a.applied_at DESC
    `).all(job_id) as any[];

    const csv = buildCsv(rows);
    const filename = `applicants_${job.title.replace(/\s+/g, '_')}.csv`;
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(csv);
  } catch (error) {
    console.error('Export job applicants error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const exportAllApplicants = (req: AuthRequest, res: Response) => {
  try {
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user!.id) as any;
    if (!company) return res.status(404).json({ detail: 'Company not found' });

    const rows = db.prepare(`
      SELECT 
        u.full_name as "Full Name", u.email as "Email",
        s.phone as "Phone", c.name as "College",
        j.title as "Job Title", a.status as "Status",
        a.applied_at as "Applied At"
      FROM applications a
      JOIN students s ON a.student_id = s.id
      JOIN users u ON s.user_id = u.id
      LEFT JOIN colleges c ON s.college_id = c.id
      JOIN jobs j ON a.job_id = j.id
      WHERE j.company_id = ?
      ORDER BY a.applied_at DESC
    `).all(company.id) as any[];

    const csv = buildCsv(rows);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="all_applicants.csv"');
    return res.send(csv);
  } catch (error) {
    console.error('Export all applicants error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};
