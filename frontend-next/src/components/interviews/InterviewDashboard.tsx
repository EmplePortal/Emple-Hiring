'use client';

import { useEffect, useState } from 'react';
import { interviewService } from '@/services/interviewService';
import { InterviewDashboardStats, CandidateInterviewInfo } from '@/types/interview';
import { Badge } from '../ui/Badge';

export default function InterviewDashboard() {
  const [stats, setStats] = useState<InterviewDashboardStats | null>(null);
  const [candidates, setCandidates] = useState<CandidateInterviewInfo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsData, candidatesData] = await Promise.all([
        interviewService.getDashboardStats(),
        interviewService.getCandidatesInfo(),
      ]);
      setStats(statsData);
      setCandidates(candidatesData);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'success' | 'warning' | 'error' | 'default'> = {
      scheduled: 'default',
      in_progress: 'warning',
      completed: 'success',
      cancelled: 'error',
      no_show: 'error',
    };
    return <Badge variant={variants[status] || 'default'}>{status.replace('_', ' ')}</Badge>;
  };

  if (loading) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-3xl font-bold">Interview Dashboard</h1>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="glass p-6 rounded-lg">
            <div className="text-sm text-slate-600 dark:text-slate-400">Upcoming Interviews</div>
            <div className="text-3xl font-bold mt-2">{stats.upcoming_interviews}</div>
          </div>
          <div className="glass p-6 rounded-lg">
            <div className="text-sm text-slate-600 dark:text-slate-400">Completed</div>
            <div className="text-3xl font-bold mt-2">{stats.completed_interviews}</div>
          </div>
          <div className="glass p-6 rounded-lg">
            <div className="text-sm text-slate-600 dark:text-slate-400">Pending Evaluations</div>
            <div className="text-3xl font-bold mt-2">{stats.pending_evaluations}</div>
          </div>
          <div className="glass p-6 rounded-lg">
            <div className="text-sm text-slate-600 dark:text-slate-400">Total Candidates</div>
            <div className="text-3xl font-bold mt-2">{stats.total_candidates}</div>
          </div>
        </div>
      )}

      <div className="glass p-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4">Candidates</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700">
                <th className="text-left py-3 px-4">Candidate</th>
                <th className="text-left py-3 px-4">Job</th>
                <th className="text-left py-3 px-4">Round</th>
                <th className="text-left py-3 px-4">Status</th>
                <th className="text-left py-3 px-4">Scheduled</th>
                <th className="text-left py-3 px-4">Rating</th>
              </tr>
            </thead>
            <tbody>
              {candidates.map((candidate) => (
                <tr key={candidate.student_id} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="py-3 px-4">
                    <div className="font-medium">{candidate.student_name}</div>
                    <div className="text-sm text-slate-600 dark:text-slate-400">{candidate.student_email}</div>
                  </td>
                  <td className="py-3 px-4">{candidate.job_title}</td>
                  <td className="py-3 px-4">{candidate.current_round}</td>
                  <td className="py-3 px-4">{getStatusBadge(candidate.interview_status)}</td>
                  <td className="py-3 px-4">
                    {candidate.scheduled_at
                      ? new Date(candidate.scheduled_at).toLocaleString()
                      : 'Not scheduled'}
                  </td>
                  <td className="py-3 px-4">
                    {candidate.overall_rating ? `${candidate.overall_rating}/5` : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
