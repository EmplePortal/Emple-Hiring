export type InterviewMode = 'google_meet' | 'zoom' | 'built_in' | 'in_person';
export type InterviewStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled' | 'rescheduled' | 'no_show';
export type InterviewRoundType = 'technical' | 'managerial' | 'hr' | 'behavioral' | 'case_study';
export type InterviewDecision = 'selected' | 'rejected' | 'on_hold' | 'move_to_next_round';

export interface InterviewRound {
  id: number;
  job_id: number;
  round_name: string;
  round_type: InterviewRoundType;
  round_order: number;
  description?: string;
  duration_minutes: number;
  is_active: boolean;
  created_at: string;
}

export interface InterviewerAssignment {
  id: number;
  interviewer_user_id: number;
  interviewer_name: string;
  interviewer_designation?: string;
  interviewer_email: string;
  is_primary: boolean;
  assigned_at: string;
}

export interface Interview {
  id: number;
  application_id: number;
  round_id: number;
  scheduled_at: string;
  duration_minutes: number;
  mode: InterviewMode;
  meeting_link?: string;
  meeting_id?: string;
  location?: string;
  status: InterviewStatus;
  notes?: string;
  created_at: string;
  assignments: InterviewerAssignment[];
  application?: {
    id: number;
    status: string;
    student: {
      id: number;
      user: {
        full_name: string;
        email: string;
      };
    };
    job: {
      id: number;
      title: string;
    };
  };
  round?: InterviewRound;
}

export interface InterviewEvaluation {
  id: number;
  interview_id: number;
  interviewer_user_id: number;
  interviewer_name?: string; // Added field
  technical_skills?: number;
  communication?: number;
  problem_solving?: number;
  cultural_fit?: number;
  overall_rating: number;
  strengths?: string;
  weaknesses?: string;
  comments?: string;
  decision: InterviewDecision;
  evaluated_at: string;
}

export interface InterviewRecording {
  id: number;
  interview_id: number;
  recording_url: string;
  recording_duration_seconds?: number;
  file_size_bytes?: number;
  storage_provider?: string;
  meta_data?: Record<string, any>;
  created_at: string;
}

export interface InterviewDashboardStats {
  upcoming_interviews: number;
  completed_interviews: number;
  pending_evaluations: number;
  total_candidates: number;
}

export interface CandidateInterviewInfo {
  interview_id: number;
  student_id: number;
  student_name: string;
  student_email: string;
  job_title: string;
  current_round: string;
  interview_status: InterviewStatus;
  scheduled_at?: string;
  overall_rating?: number;
}

export interface InterviewAnalytics {
  average_rating: number;
  total_interviews: number;
  selection_rate: number;
  rejection_rate: number;
  interviews_by_round: Record<string, number>;
  interviews_by_status: Record<string, number>;
}

export interface CreateInterviewRound {
  job_id: number;
  round_name: string;
  round_type: InterviewRoundType;
  round_order: number;
  description?: string;
  duration_minutes?: number;
}

export interface CreateInterview {
  application_id: number;
  round_id: number;
  scheduled_at: string;
  duration_minutes?: number;
  mode: InterviewMode;
  location?: string;
  notes?: string;
  interviewers: {
    interviewer_user_id: number;
    interviewer_name: string;
    interviewer_designation?: string;
    interviewer_email: string;
    is_primary?: boolean;
  }[];
}

export interface CreateInterviewEvaluation {
  interview_id: number;
  technical_skills?: number;
  communication?: number;
  problem_solving?: number;
  cultural_fit?: number;
  overall_rating: number;
  strengths?: string;
  weaknesses?: string;
  comments?: string;
  decision: InterviewDecision;
}
