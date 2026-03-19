import { api } from './api';
import {
  Interview,
  InterviewRound,
  InterviewEvaluation,
  InterviewRecording,
  InterviewDashboardStats,
  CandidateInterviewInfo,
  InterviewAnalytics,
  CreateInterviewRound,
  CreateInterview,
  CreateInterviewEvaluation,
  InterviewStatus,
} from '../types/interview';

export const interviewService = {
  // Interview Rounds
  createRound: async (data: CreateInterviewRound): Promise<InterviewRound> => {
    const response = await api.post('/interviews/rounds/', data);
    return response.data;
  },

  getRoundsByJob: async (jobId: number): Promise<InterviewRound[]> => {
    const response = await api.get(`/interviews/rounds/job/${jobId}/`);
    return response.data;
  },

  updateRound: async (roundId: number, data: Partial<CreateInterviewRound>): Promise<InterviewRound> => {
    const response = await api.put(`/interviews/rounds/${roundId}/`, data);
    return response.data;
  },

  deleteRound: async (roundId: number): Promise<void> => {
    await api.delete(`/interviews/rounds/${roundId}/`);
  },

  // Interviews
  scheduleInterview: async (data: CreateInterview): Promise<Interview> => {
    const response = await api.post('/interviews/', data);
    return response.data;
  },

  getInterviews: async (status?: InterviewStatus): Promise<Interview[]> => {
    const params = status ? { status } : {};
    const response = await api.get('/interviews/', { params });
    return response.data;
  },

  getInterview: async (interviewId: number): Promise<Interview> => {
    const response = await api.get(`/interviews/${interviewId}/`);
    return response.data;
  },

  updateInterview: async (interviewId: number, data: Partial<CreateInterview>): Promise<Interview> => {
    const response = await api.put(`/interviews/${interviewId}/`, data);
    return response.data;
  },

  delegateInterview: async (interviewId: number, data: {
    new_interviewer_user_id: number;
    new_interviewer_name: string;
    new_interviewer_email: string;
    new_interviewer_designation?: string;
    transfer_notes?: string;
    remove_current_interviewer?: boolean;
  }): Promise<Interview> => {
    const response = await api.post(`/interviews/${interviewId}/delegate/`, data);
    return response.data;
  },

  // Evaluations
  submitEvaluation: async (data: CreateInterviewEvaluation): Promise<InterviewEvaluation> => {
    const response = await api.post('/interviews/evaluations/', data);
    return response.data;
  },

  getEvaluations: async (interviewId: number): Promise<InterviewEvaluation[]> => {
    const response = await api.get(`/interviews/evaluations/${interviewId}/`);
    return response.data;
  },

  // Recordings
  uploadRecording: async (data: {
    interview_id: number;
    recording_url: string;
    recording_duration_seconds?: number;
    file_size_bytes?: number;
    storage_provider?: string;
    meta_data?: Record<string, any>;
  }): Promise<InterviewRecording> => {
    const response = await api.post('/interviews/recordings/', data);
    return response.data;
  },

  getRecordings: async (interviewId: number): Promise<InterviewRecording[]> => {
    const response = await api.get(`/interviews/recordings/${interviewId}/`);
    return response.data;
  },

  // Dashboard & Analytics
  getDashboardStats: async (): Promise<InterviewDashboardStats> => {
    const response = await api.get('/interviews/dashboard/stats/');
    return response.data;
  },

  getCandidatesInfo: async (): Promise<CandidateInterviewInfo[]> => {
    const response = await api.get('/interviews/dashboard/candidates/');
    return response.data;
  },

  getAnalytics: async (): Promise<InterviewAnalytics> => {
    const response = await api.get('/interviews/analytics/');
    return response.data;
  },
};
