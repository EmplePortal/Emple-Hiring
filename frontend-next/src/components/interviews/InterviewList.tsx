'use client';

import { useEffect, useState } from 'react';
import { interviewService } from '@/services/interviewService';
import { Interview, InterviewStatus } from '@/types/interview';
import { Badge } from '../ui/Badge';

interface InterviewListProps {
  onScheduleClick?: () => void;
  onEvaluateClick?: (interviewId: number) => void;
}

export default function InterviewList({ onScheduleClick, onEvaluateClick }: InterviewListProps) {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<InterviewStatus | 'all'>('all');

  useEffect(() => {
    loadInterviews();
  }, [filter]);

  const loadInterviews = async () => {
    try {
      const data = await interviewService.getInterviews(
        filter === 'all' ? undefined : filter
      );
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
      rescheduled: 'warning',
    };
    return <Badge variant={variants[status] || 'default'}>{status.replace('_', ' ')}</Badge>;
  };

  const getModeBadge = (mode: string) => {
    const labels: Record<string, string> = {
      google_meet: 'Google Meet',
      zoom: 'Zoom',
      built_in: 'Built-in',
      in_person: 'In Person',
    };
    return <Badge variant="outline">{labels[mode] || mode}</Badge>;
  };

  if (loading) {
    return <div className="p-6">Loading interviews...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg ${
              filter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilter('scheduled')}
            className={`px-4 py-2 rounded-lg ${
              filter === 'scheduled'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            Scheduled
          </button>
          <button
            onClick={() => setFilter('completed')}
            className={`px-4 py-2 rounded-lg ${
              filter === 'completed'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            Completed
          </button>
        </div>
        {onScheduleClick && (
          <button
            onClick={onScheduleClick}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
          >
            + Schedule Interview
          </button>
        )}
      </div>

      {interviews.length === 0 ? (
        <div className="glass p-12 rounded-lg text-center">
          <p className="text-slate-600 dark:text-slate-400 mb-4">
            No interviews found
          </p>
          {onScheduleClick && (
            <button
              onClick={onScheduleClick}
              className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700"
            >
              Schedule Your First Interview
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {interviews.map((interview) => (
            <div key={interview.id} className="glass p-6 rounded-lg">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <div className="font-bold text-lg">Interview #{interview.id}</div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">
                    {new Date(interview.scheduled_at).toLocaleString()}
                  </div>
                </div>
                <div className="flex gap-2">
                  {getStatusBadge(interview.status)}
                  {getModeBadge(interview.mode)}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">Duration</div>
                  <div className="font-medium">{interview.duration_minutes} minutes</div>
                </div>
                {interview.meeting_link && (
                  <div>
                    <div className="text-sm text-slate-600 dark:text-slate-400">Meeting Link</div>
                    <a
                      href={interview.meeting_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 hover:underline font-medium"
                    >
                      Join Meeting
                    </a>
                  </div>
                )}
                {interview.location && (
                  <div>
                    <div className="text-sm text-slate-600 dark:text-slate-400">Location</div>
                    <div className="font-medium">{interview.location}</div>
                  </div>
                )}
              </div>

              {interview.assignments.length > 0 && (
                <div className="mb-4">
                  <div className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                    Interviewers
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {interview.assignments.map((assignment) => (
                      <div
                        key={assignment.id}
                        className="glass px-3 py-1 rounded-full text-sm flex items-center gap-2"
                      >
                        <span>{assignment.interviewer_name}</span>
                        {assignment.is_primary && (
                          <Badge variant="indigo" className="text-[8px] px-2 py-0">
                            PRIMARY
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {interview.notes && (
                <div className="mb-4">
                  <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">Notes</div>
                  <div className="text-sm">{interview.notes}</div>
                </div>
              )}

              {interview.status === 'completed' && onEvaluateClick && (
                <button
                  onClick={() => onEvaluateClick(interview.id)}
                  className="w-full bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
                >
                  Submit Evaluation
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
