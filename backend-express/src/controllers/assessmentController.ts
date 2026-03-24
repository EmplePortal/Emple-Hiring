import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import db from '../config/db';

// --- Assessments ---

export const listAssessments = (req: AuthRequest, res: Response) => {
  try {
    const assessments = db.prepare('SELECT * FROM assessments ORDER BY created_at DESC').all();
    return res.json(assessments);
  } catch (error) {
    console.error('List assessments error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const getAssessment = (req: AuthRequest, res: Response) => {
  try {
    const { assessment_id } = req.params;
    const assessment = db.prepare('SELECT * FROM assessments WHERE id = ?').get(assessment_id);
    if (!assessment) return res.status(404).json({ detail: 'Assessment not found' });
    return res.json(assessment);
  } catch (error) {
    console.error('Get assessment error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

// --- Question Banks ---

export const createQuestionBank = (req: AuthRequest, res: Response) => {
  try {
    const { name, description, category, subject, difficulty_level, is_public, tags } = req.body;
    const now = new Date().toISOString();
    const id = require('crypto').randomUUID().replace(/-/g, '');
    db.prepare(`
      INSERT INTO question_banks (id, name, description, category, subject, difficulty_level, tags, is_public, is_active, created_by, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `).run(id, name, description, category, subject, difficulty_level ?? 'mixed', JSON.stringify(tags ?? []), is_public ? 1 : 0, req.user!.id, now, now);
    return res.status(201).json(db.prepare('SELECT * FROM question_banks WHERE id = ?').get(id));
  } catch (error) {
    console.error('Create question bank error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const addQuestionToBank = (req: AuthRequest, res: Response) => {
  try {
    const { bank_id } = req.params;
    const bank = db.prepare('SELECT * FROM question_banks WHERE id = ?').get(bank_id);
    if (!bank) return res.status(404).json({ detail: 'Question bank not found' });

    const { question_text, section_type, difficulty, options, correct_answer, explanation, skills, topics, time_limit_seconds, memory_limit_mb, code_templates, test_cases } = req.body;
    const now = new Date().toISOString();
    const qid = require('crypto').randomUUID().replace(/-/g, '');

    db.prepare(`
      INSERT INTO questions (id, section_type, question_text, options, correct_answer, explanation, difficulty, skills, topics, time_limit_seconds, memory_limit_mb, code_templates, created_by, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `).run(
      qid, section_type, question_text,
      options ? JSON.stringify(options) : null,
      correct_answer ? JSON.stringify(correct_answer) : null,
      explanation ?? '',
      difficulty ?? 'medium',
      JSON.stringify(skills ?? []),
      JSON.stringify(topics ?? []),
      time_limit_seconds ?? 30,
      memory_limit_mb ?? 256,
      code_templates ? JSON.stringify(code_templates) : null,
      req.user!.id, now, now
    );

    // Link to bank
    db.prepare('INSERT INTO question_bank_questions (question_bank_id, question_id) VALUES (?, ?)').run(bank_id, qid);

    // Insert test cases if coding
    if (test_cases && Array.isArray(test_cases)) {
      for (const tc of test_cases) {
        db.prepare(`
          INSERT INTO coding_test_cases (question_id, input_data, expected_output, is_hidden, created_at)
          VALUES (?, ?, ?, ?, ?)
        `).run(qid, tc.input_data, tc.expected_output, tc.is_hidden ? 1 : 0, now);
      }
    }

    return res.status(201).json(db.prepare('SELECT * FROM questions WHERE id = ?').get(qid));
  } catch (error) {
    console.error('Add question to bank error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const updateQuestion = (req: AuthRequest, res: Response) => {
  try {
    const { question_id } = req.params;
    const { question_text, section_type, difficulty, options, correct_answer, explanation, skills, topics, time_limit_seconds, memory_limit_mb, code_templates } = req.body;
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE questions SET question_text = ?, section_type = ?, difficulty = ?, options = ?, correct_answer = ?, explanation = ?, skills = ?, topics = ?, time_limit_seconds = ?, memory_limit_mb = ?, code_templates = ?, updated_at = ?
      WHERE id = ?
    `).run(
      question_text, section_type, difficulty,
      options ? JSON.stringify(options) : null,
      correct_answer ? JSON.stringify(correct_answer) : null,
      explanation ?? '',
      JSON.stringify(skills ?? []),
      JSON.stringify(topics ?? []),
      time_limit_seconds ?? 30,
      memory_limit_mb ?? 256,
      code_templates ? JSON.stringify(code_templates) : null,
      now, question_id
    );

    return res.json(db.prepare('SELECT * FROM questions WHERE id = ?').get(question_id));
  } catch (error) {
    console.error('Update question error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const removeQuestionFromBank = (req: AuthRequest, res: Response) => {
  try {
    const { bank_id, question_id } = req.params;
    db.prepare('DELETE FROM question_bank_questions WHERE question_bank_id = ? AND question_id = ?').run(bank_id, question_id);
    return res.status(204).send();
  } catch (error) {
    console.error('Remove question from bank error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};


export const listQuestionBanks = (req: AuthRequest, res: Response) => {
  try {
    const { page = 1, per_page = 20, category, search } = req.query;
    const offset = (Number(page) - 1) * Number(per_page);

    let query = 'SELECT * FROM question_banks WHERE 1=1';
    const params: any[] = [];

    if (category) { query += ' AND category = ?'; params.push(category); }
    if (search) { query += ' AND name LIKE ?'; params.push(`%${search}%`); }

    const total = (db.prepare(query.replace('SELECT *', 'SELECT COUNT(*) as count')).get(...params) as any).count;
    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(per_page), offset);

    const banks = db.prepare(query).all(...params);
    return res.json({ banks, items: banks, total, page: Number(page), per_page: Number(per_page) });
  } catch (error) {
    console.error('List question banks error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const getQuestionBankStats = (req: AuthRequest, res: Response) => {
  try {
    const total = (db.prepare('SELECT COUNT(*) as count FROM question_banks').get() as any).count;
    const totalQuestions = (db.prepare('SELECT COUNT(*) as count FROM questions').get() as any).count;
    const byCategory = db.prepare('SELECT category, COUNT(*) as count FROM question_banks GROUP BY category').all();
    return res.json({ total_banks: total, total_questions: totalQuestions, by_category: byCategory });
  } catch (error) {
    console.error('Question bank stats error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const getQuestionBank = (req: AuthRequest, res: Response) => {
  try {
    const { bank_id } = req.params;
    const bank = db.prepare('SELECT * FROM question_banks WHERE id = ?').get(bank_id);
    if (!bank) return res.status(404).json({ detail: 'Question bank not found' });
    return res.json(bank);
  } catch (error) {
    console.error('Get question bank error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const getBankQuestions = (req: AuthRequest, res: Response) => {
  try {
    const { bank_id } = req.params;
    const questions = db.prepare(`
      SELECT q.* FROM questions q
      JOIN question_bank_questions qbq ON q.id = qbq.question_id
      WHERE qbq.question_bank_id = ?
    `).all(bank_id);
    return res.json({ questions, items: questions, total: questions.length });
  } catch (error) {
    console.error('Get bank questions error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

// --- Blueprints ---

export const listBlueprints = (req: AuthRequest, res: Response) => {
  try {
    const blueprints = db.prepare('SELECT * FROM test_blueprints ORDER BY created_at DESC').all();
    return res.json(blueprints);
  } catch (error) {
    console.error('List blueprints error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const getBlueprint = (req: AuthRequest, res: Response) => {
  try {
    const { blueprint_id } = req.params;
    const blueprint = db.prepare('SELECT * FROM test_blueprints WHERE id = ?').get(blueprint_id);
    if (!blueprint) return res.status(404).json({ detail: 'Blueprint not found' });

    const sections = db.prepare('SELECT * FROM blueprint_sections WHERE blueprint_id = ?').all(blueprint_id);
    return res.json({ ...blueprint as object, sections });
  } catch (error) {
    console.error('Get blueprint error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

// --- Assessment Attempts ---

export const getAttemptStatus = (req: AuthRequest, res: Response) => {
  try {
    const { assessment_id } = req.params;
    const student = db.prepare('SELECT * FROM students WHERE user_id = ?').get(req.user!.id) as any;
    if (!student) return res.status(404).json({ detail: 'Student not found' });

    const attempt = db.prepare(`
      SELECT * FROM assessment_attempts
      WHERE assessment_id = ? AND student_id = ?
      ORDER BY created_at DESC LIMIT 1
    `).get(assessment_id, student.id);

    return res.json(attempt ?? { status: 'not_started' });
  } catch (error) {
    console.error('Get attempt status error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const listStudentAttempts = (req: AuthRequest, res: Response) => {
  try {
    const student = db.prepare('SELECT * FROM students WHERE user_id = ?').get(req.user!.id) as any;
    if (!student) return res.status(404).json({ detail: 'Student not found' });

    const attempts = db.prepare(`
      SELECT 
        aa.id, aa.assessment_id, aa.application_id, aa.status, aa.is_submitted,
        aa.total_score, aa.created_at, aa.updated_at,
        a.title as assessment_title,
        ar.percentage as final_percentage
      FROM assessment_attempts aa
      JOIN assessments a ON aa.assessment_id = a.id
      LEFT JOIN assessment_results ar ON aa.id = ar.attempt_id
      WHERE aa.student_id = ?
      ORDER BY aa.created_at DESC
    `).all(student.id) as any[];

    return res.json(attempts);
  } catch (error) {
    console.error('List student attempts error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};
