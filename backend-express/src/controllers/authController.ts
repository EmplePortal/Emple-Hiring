import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../config/db';

const JWT_SECRET = process.env.JWT_SECRET || 'CHANGE_ME_SECRET_KEY';

export const register = async (req: Request, res: Response) => {
  try {
    const { email, full_name, role, password } = req.body;

    const existingUser = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as any;

    if (existingUser) {
      return res.status(400).json({ detail: 'Email already registered' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const now = new Date().toISOString().replace('T', ' ').replace('Z', '');

    const insertUser = db.prepare(`
      INSERT INTO users (email, full_name, role, password_hash, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insertUser.run(email, full_name, role, password_hash, 1, now, now);
    const userId = result.lastInsertRowid;

    // Automatically create the corresponding profile
    if (role === 'student') {
      db.prepare('INSERT INTO students (user_id, created_at, updated_at) VALUES (?, ?, ?)').run(userId, now, now);
    } else if (role === 'company') {
      db.prepare('INSERT INTO companies (user_id, name, created_at, updated_at) VALUES (?, ?, ?, ?)').run(userId, full_name, now, now);
    } else if (role === 'college') {
      db.prepare('INSERT INTO colleges (user_id, name, created_at, updated_at) VALUES (?, ?, ?, ?)').run(userId, "Update College Name", now, now);
    }

    return res.status(201).json({
      id: Number(userId),
      email,
      full_name,
      role,
    });
  } catch (error: any) {
    console.error('Registration error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(username) as any;

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ detail: 'Incorrect email or password' });
    }

    const token = jwt.sign(
      { sub: user.id.toString(), role: user.role },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    console.log(`====== LOGIN TOKEN FOR ${user.email}: ${token} ======`);

    return res.json({
      access_token: token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        is_active: user.is_active === 1,
      },
    });
  } catch (error: any) {
    console.error('Login error:', error);
    return res.status(500).json({ detail: 'Internal server error' });
  }
};
