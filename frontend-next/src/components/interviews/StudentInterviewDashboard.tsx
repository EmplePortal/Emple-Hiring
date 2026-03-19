'use client';

import { useEffect, useState } from 'react';
import { interviewService } from '@/services/interviewService';
import { Interview } from '@/types/interview';
import { Badge } from '../ui/Badge';

export default function StudentInterviewDashboard() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadInterviews();
  }, []);

  const loadInterviews = async () => {
    try {
      const data = await interviewService.getInterviews();
      setInterviews(data);
    } catch (error) {
      console.error('Failed to load interviews:', error);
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

  const getModeBadge = (mode: string) => {
    const labels: Record<string, string> = {
      google_meet: 'Google Meet',
      zoom: 'Zoom',
      built_in: 'Built-in Video',
      in_person: 'In Person',
    };
    return <Badge variant="outline">{labels[mode] || mode}</Badge>;
  };

  const upcomingInterviews = interviews.filter(
    (i) => i.status === 'scheduled' && new Date(i.scheduled_at) > new Date()
  );
  const pastInterviews = interviews.filter(
    (i) => i.status === 'completed' || new Date(i.scheduled_at) < new Date()
  );

  if (loading) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-3xl font-bold">My Interviews</h1>

      <div className="glass p-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4">Upcoming Interviews</h2>
        {upcomingInterviews.length === 0 ? (
          <p className="text-slate-600 dark:text-slate-400">No upcoming interviews</p>
        ) : (
          <div className="space-y-4">
            {upcomingInterviews.map((interview) => (
              <div key={interview.id} className="glass p-4 rounded-lg">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <div className="font-medium text-lg">Interview #{interview.id}</div>
                    <div className="text-sm text-slate-600 dark:text-slate-400">
                      {new Date(interview.scheduled_at).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {getStatusBadge(interview.status)}
                    {getModeBadge(interview.mode)}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm">
                    <span className="text-slate-600 dark:text-slate-400">Duration:</span>{' '}
                    {interview.duration_minutes} minutes
                  </div>
                  {interview.meeting_link && (
                    <div className="text-sm">
                      <span className="text-slate-600 dark:text-slate-400">Meeting Link:</span>{' '}
                      <a
                        href={interview.meeting_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-600 hover:underline"
                      >
                        Join Interview
                      </a>
                    </div>
                  )}
                  {interview.location && (
                    <div className="text-sm">
                      <span className="text-slate-600 dark:text-slate-400">Location:</span>{' '}
                      {interview.location}
                    </div>
                  )}
                  {interview.notes && (
                    <div className="text-sm">
                      <span className="text-slate-600 dark:text-slate-400">Notes:</span> {interview.notes}
                    </div>
                  )}
                  {interview.assignments.length > 0 && (
                    <div className="text-sm">
                      <span className="text-slate-600 dark:text-slate-400">Interviewers:</span>
                      <div className="mt-1 space-y-1">
                        {interview.assignments.map((assignment) => (
                          <div key={assignment.id} className="ml-4">
                            • {assignment.interviewer_name}
                            {assignment.interviewer_designation && ` (${assignment.interviewer_designation})`}
                            {assignment.is_primary && (
                              <Badge variant="indigo" className="ml-2">
                                Primary
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                {interview.meeting_link && new Date(interview.scheduled_at) <= new Date() && (
                  <button className="mt-4 w-full bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700">
                    Join Interview Now
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="glass p-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4">Interview History</h2>
        {pastInterviews.length === 0 ? (
          <p className="text-slate-600 dark:text-slate-400">No past interviews</p>
        ) : (
          <div className="space-y-4">
            {pastInterviews.map((interview) => (
              <div key={interview.id} className="glass p-4 rounded-lg">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-medium">Interview #{interview.id}</div>
                    <div className="text-sm text-slate-600 dark:text-slate-400">
                      {new Date(interview.scheduled_at).toLocaleString()}
                    </div>
                  </div>
                  {getStatusBadge(interview.status)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
