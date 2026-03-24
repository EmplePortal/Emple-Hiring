import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import authRoutes from './routes/authRoutes';
import jobRoutes from './routes/jobRoutes';
import applicationRoutes from './routes/applicationRoutes';
import companyRoutes from './routes/companyRoutes';
import collegeRoutes from './routes/collegeRoutes';
import studentRoutes from './routes/studentRoutes';
import notificationRoutes from './routes/notificationRoutes';
import interviewRoutes from './routes/interviewRoutes';
import assessmentRoutes from './routes/assessmentRoutes';
import adminRoutes from './routes/adminRoutes';
import path from 'path';
import fs from 'fs';

const app = express();
const PORT = process.env.PORT || 8001;

// Middlewares
app.use(cors({
  origin: [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3001",
    "http://localhost:3002",
  ],
  credentials: true,
}));
app.use(helmet({
  crossOriginResourcePolicy: false, // For serving static files
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files setup
const staticDirs = ['static/resumes', 'static/documents', 'static/profile_photos'];
staticDirs.forEach(dir => {
  const fullPath = path.join(__dirname, '..', dir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
  }
});
app.use('/static', express.static(path.join(__dirname, '..', 'static')));

// Routes
app.use('/auth', authRoutes);
app.use('/jobs', jobRoutes);
app.use('/applications', applicationRoutes);
app.use('/company', companyRoutes);
app.use('/college', collegeRoutes);
app.use('/student', studentRoutes);
app.use('/notifications', notificationRoutes);
app.use('/interviews', interviewRoutes);
app.use('/assessment', assessmentRoutes);
app.use('/admin', adminRoutes);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

export default app;
