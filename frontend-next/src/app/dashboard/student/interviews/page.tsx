'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { interviewService } from '@/services/interviewService';
import { Interview } from '@/types/interview';
import { 
  Calendar, 
  Clock, 
  Video,
  MapPin,
  Users,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  FileText,
  Building2
} from 'lucide-react';

export default function StudentInterviewsPage() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('all');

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

  const now = new Date();
  const upcomingInterviews = interviews.filter(
    (i) => i.status === 'scheduled' && new Date(i.scheduled_at) > now
  );
  const pastInterviews = interviews.filter(
    (i) => i.status === 'completed' || (i.status !== 'scheduled' && new Date(i.scheduled_at) <= now)
  );

  const filteredInterviews = 
    filter === 'upcoming' ? upcomingInterviews :
    filter === 'past' ? pastInterviews :
    interviews;

  const getStatusConfig = (status: string, scheduledAt: string) => {
    const isPast = new Date(scheduledAt) < now;
    const config: Record<string, { variant: 'success' | 'warning' | 'error' | 'default', icon: any, label: string }> = {
      scheduled: { variant: 'default', icon: Clock, label: 'Scheduled' },
      in_progress: { variant: 'warning', icon: Video, label: 'In Progress' },
      completed: { variant: 'success', icon: CheckCircle, label: 'Completed' },
      cancelled: { variant: 'error', icon: AlertCircle, label: 'Cancelled' },
      no_show: { variant: 'error', icon: AlertCircle, label: 'No Show' },
    };
    return config[status] || config.scheduled;
  };

  const getModeLabel = (mode: string) => {
    const labels: Record<string, string> = {
      google_meet: 'Google Meet',
      zoom: 'Zoom',
      built_in: 'Built-in Video',
      in_person: 'In Person',
    };
    return labels[mode] || mode;
  };

  const isJoinable = (interview: Interview) => {
    const scheduledTime = new Date(interview.scheduled_at);
    const timeDiff = scheduledTime.getTime() - now.getTime();
    const minutesUntil = timeDiff / (1000 * 60);
    return interview.status === 'scheduled' && minutesUntil <= 15 && minutesUntil >= -interview.duration_minutes;
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-8">
          <div className="h-12 bg-gray-200 dark:bg-gray-800 rounded-xl max-w-2xl" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-gray-200 dark:bg-gray-800 rounded-xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-64 bg-gray-200 dark:bg-gray-800 rounded-xl" />
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">My Interviews</h1>
          <p className="text-gray-500 dark:text-gray-400">View and manage your scheduled interviews</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-6 border-none shadow-sm dark:bg-gray-900">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Upcoming</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{upcomingInterviews.length}</p>
              </div>
              <div className="bg-blue-50 dark:bg-blue-900/30 p-3 rounded-xl">
                <Calendar className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </Card>
          <Card className="p-6 border-none shadow-sm dark:bg-gray-900">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Completed</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {interviews.filter(i => i.status === 'completed').length}
                </p>
              </div>
              <div className="bg-green-50 dark:bg-green-900/30 p-3 rounded-xl">
                <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </Card>
          <Card className="p-6 border-none shadow-sm dark:bg-gray-900">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{interviews.length}</p>
              </div>
              <div className="bg-indigo-50 dark:bg-indigo-900/30 p-3 rounded-xl">
                <Video className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
              </div>
            </div>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex items-center space-x-3">
          <Button 
            variant={filter === 'all' ? 'primary' : 'outline'} 
            size="sm"
            onClick={() => setFilter('all')}
            className="rounded-full"
          >
            All
          </Button>
          <Button 
            variant={filter === 'upcoming' ? 'primary' : 'outline'} 
            size="sm"
            onClick={() => setFilter('upcoming')}
            className="rounded-full"
          >
            Upcoming ({upcomingInterviews.length})
          </Button>
          <Button 
            variant={filter === 'past' ? 'primary' : 'outline'} 
            size="sm"
            onClick={() => setFilter('past')}
            className="rounded-full"
          >
            Past ({pastInterviews.length})
          </Button>
        </div>

        {/* Interviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredInterviews.length > 0 ? (
            filteredInterviews.map((interview) => {
              const statusConfig = getStatusConfig(interview.status, interview.scheduled_at);
              const StatusIcon = statusConfig.icon;
              const canJoin = isJoinable(interview);

              return (
                <Card key={interview.id} className="hover:shadow-lg transition-all border-none shadow-sm dark:bg-gray-900 overflow-hidden flex flex-col">
                  <div className="p-6 flex-1">
                    <div className="flex items-start justify-between mb-4">
                      <div className="bg-indigo-50 dark:bg-indigo-900/30 p-3 rounded-xl">
                        <Video className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                      </div>
                      <Badge variant={statusConfig.variant} className="flex items-center gap-1">
                        <StatusIcon className="w-3 h-3" />
                        {statusConfig.label}
                      </Badge>
                    </div>
                    
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                      Interview #{interview.id}
                    </h3>
                    
                    <div className="space-y-3 mb-6">
                      <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                        <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                        <span>
                          {new Date(interview.scheduled_at).toLocaleDateString('en-IN', { 
                            timeZone: 'Asia/Kolkata',
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </span>
                      </div>
                      <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                        <Clock className="w-4 h-4 mr-2 text-gray-400" />
                        <span>
                          {new Date(interview.scheduled_at).toLocaleTimeString('en-IN', { 
                            timeZone: 'Asia/Kolkata',
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })} ({interview.duration_minutes} mins)
                        </span>
                      </div>
                      <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                        <Video className="w-4 h-4 mr-2 text-gray-400" />
                        <span>{getModeLabel(interview.mode)}</span>
                      </div>
                      {interview.location && (
                        <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                          <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                          <span className="line-clamp-1">{interview.location}</span>
                        </div>
                      )}
                      {interview.assignments && interview.assignments.length > 0 && (
                        <div className="flex items-start text-sm text-gray-500 dark:text-gray-400">
                          <Users className="w-4 h-4 mr-2 mt-0.5 text-gray-400 flex-shrink-0" />
                          <div className="flex-1">
                            {interview.assignments.map((a, idx) => (
                              <div key={a.id}>
                                {a.interviewer_name}
                                {a.interviewer_designation && ` (${a.interviewer_designation})`}
                                {idx < interview.assignments.length - 1 && ', '}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {interview.notes && (
                        <div className="flex items-start text-sm text-gray-500 dark:text-gray-400">
                          <FileText className="w-4 h-4 mr-2 mt-0.5 text-gray-400 flex-shrink-0" />
                          <span className="line-clamp-2">{interview.notes}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="p-4 bg-gray-50/50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800">
                    {canJoin && interview.meeting_link ? (
                      <a 
                        href={interview.meeting_link} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="block"
                      >
                        <Button className="w-full bg-green-600 hover:bg-green-700 font-bold">
                          <Video className="w-4 h-4 mr-2" />
                          Join Interview Now
                          <ExternalLink className="w-4 h-4 ml-2" />
                        </Button>
                      </a>
                    ) : interview.meeting_link && interview.status === 'scheduled' ? (
                      <Button variant="outline" className="w-full" disabled>
                        <Clock className="w-4 h-4 mr-2" />
                        Available 15 mins before
                      </Button>
                    ) : interview.status === 'completed' ? (
                      <Button variant="ghost" className="w-full text-gray-600 dark:text-gray-400">
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Interview Completed
                      </Button>
                    ) : (
                      <Button variant="outline" className="w-full">
                        View Details
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })
          ) : (
            <div className="col-span-full py-20 text-center">
              <div className="bg-gray-100 dark:bg-gray-800 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                {filter === 'upcoming' ? 'No upcoming interviews' : 
                 filter === 'past' ? 'No past interviews' : 
                 'No interviews scheduled'}
              </h3>
              <p className="text-gray-500 max-w-sm mx-auto">
                {filter === 'all' 
                  ? 'Your scheduled interviews will appear here once companies schedule them.'
                  : 'Check back later for updates.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
