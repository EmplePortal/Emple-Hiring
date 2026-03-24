import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import db from '../config/db';

export const listJobs = (req: AuthRequest, res: Response) => {
  try {
    const jobs = db.prepare(`
      SELECT j.*, c.name as company_name, c.location as company_location
      FROM jobs j
      JOIN companies c ON j.company_id = c.id
      WHERE j.is_active = 1
    `).all() as any[];

    const result = jobs.map(job => ({
      id: job.id,
      title: job.title,
      company_name: job.company_name,
      location: job.location || job.company_location,
      type: job.hiring_type,
      salary_range: job.salary_range || "Competitive",
      deadline: job.application_end_date,
      description: job.description,
      status: job.is_active === 1 ? "open" : "closed",
      assessment_id: job.assessment_id
    }));

    return res.json(result);
  } catch (error) {
    console.error('List jobs error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const getJobDetail = (req: AuthRequest, res: Response) => {
  try {
    const { job_id } = req.params;
    const job = db.prepare(`
      SELECT j.*, c.name as company_name, c.location as company_location
      FROM jobs j
      JOIN companies c ON j.company_id = c.id
      WHERE j.id = ?
    `).get(job_id) as any;

    if (!job) {
      return res.status(404).json({ detail: 'Job not found' });
    }

    return res.json({
      id: job.id,
      title: job.title,
      company_id: job.company_id,
      company_name: job.company_name,
      location: job.location || job.company_location,
      type: job.hiring_type,
      salary_range: job.salary_range || "Competitive",
      deadline: job.application_end_date,
      description: job.description,
      status: job.is_active === 1 ? "open" : "closed",
      requirements: job.requirements ? job.requirements.split("\n") : [],
      qualifications: {
        min_qualification: job.min_qualification,
        preferred_qualification: job.preferred_qualification,
      },
      assessment_id: job.assessment_id
    });
  } catch (error) {
    console.error('Get job detail error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const createJob = (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const company = db.prepare('SELECT id FROM companies WHERE user_id = ?').get(userId) as any;

    if (!company) {
      return res.status(403).json({ detail: 'Company profile not found' });
    }

    const {
      assessment_id,
      title,
      description,
      location,
      salary_range,
      requirements,
      min_qualification,
      preferred_qualification,
      eligibility_criteria,
      hiring_type,
      application_start_date,
      application_end_date
    } = req.body;

    const now = new Date().toISOString().replace('T', ' ').replace('Z', '');

    const insertJob = db.prepare(`
      INSERT INTO jobs (
        company_id, assessment_id, title, description, location, 
        salary_range, requirements, min_qualification, preferred_qualification, 
        eligibility_criteria, hiring_type, is_active, application_start_date, 
        application_end_date, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insertJob.run(
      company.id,
      assessment_id || null,
      title,
      description,
      location || null,
      salary_range || null,
      requirements || null,
      min_qualification || null,
      preferred_qualification || null,
      eligibility_criteria ? JSON.stringify(eligibility_criteria) : null,
      hiring_type,
      1,
      application_start_date || null,
      application_end_date || null,
      now,
      now
    );

    return res.status(201).json({
      id: Number(result.lastInsertRowid),
      title,
      company_id: company.id,
    });
  } catch (error) {
    console.error('Create job error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};
