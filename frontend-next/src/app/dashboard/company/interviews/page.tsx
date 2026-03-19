'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { interviewService } from '@/services/interviewService';
import { CandidateInterviewInfo, InterviewDashboardStats } from '@/types/interview';
import { 
  Calendar, 
  Search, 
  Clock, 
  Users, 
  Video,
  CheckCircle,
  XCircle,
  AlertCircle,
  ChevronRight,
  BarChart3,
  TrendingUp,
  X
} from 'lucide-react';
import Link from 'next/link';
import DelegateInterviewForm from '@/components/interviews/DelegateInterviewForm';

export default function CompanyInterviewsPage() {
  const [interviews, setInterviews] = useState<CandidateInterviewInfo[]>([]);
  const [stats, setStats] = useState<InterviewDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  
  // Delegation State
  const [delegatingInterview, setDelegatingInterview] = useState<CandidateInterviewInfo | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsData, candidatesData] = await Promise.all([
        interviewService.getDashboardStats(),
        interviewService.getCandidatesInfo(),
      ]);
      setStats(statsData);
      setInterviews(candidatesData);
    } catch (err) {
      console.error('Failed to fetch interviews:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredInterviews = interviews.filter(interview => {
    const matchesSearch = interview.student_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         interview.job_title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || interview.interview_status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: 'success' | 'warning' | 'error' | 'default', icon: any }> = {
      scheduled: { variant: 'default', icon: Clock },
      in_progress: { variant: 'warning', icon: Video },
      completed: { variant: 'success', icon: CheckCircle },
      cancelled: { variant: 'error', icon: XCircle },
      rescheduled: { variant: 'warning', icon: Clock },
      no_show: { variant: 'error', icon: AlertCircle },
    };
    const { variant, icon: Icon } = config[status] || { variant: 'default', icon: Clock };
    return (
      <Badge variant={variant} className="flex items-center gap-1">
        <Icon className="w-3 h-3" />
        {status.replace('_', ' ')}
      </Badge>
    );
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-8">
          <div className="h-12 bg-gray-200 dark:bg-gray-800 rounded-xl max-w-2xl" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-gray-200 dark:bg-gray-800 rounded-xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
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
        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="p-6 border-none shadow-sm dark:bg-gray-900">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Upcoming</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.upcoming_interviews}</p>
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
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.completed_interviews}</p>
                </div>
                <div className="bg-green-50 dark:bg-green-900/30 p-3 rounded-xl">
                  <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </Card>
            <Card className="p-6 border-none shadow-sm dark:bg-gray-900">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Pending Evaluations</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.pending_evaluations}</p>
                </div>
                <div className="bg-amber-50 dark:bg-amber-900/30 p-3 rounded-xl">
                  <AlertCircle className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                </div>
              </div>
            </Card>
            <Card className="p-6 border-none shadow-sm dark:bg-gray-900">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Candidates</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.total_candidates}</p>
                </div>
                <div className="bg-indigo-50 dark:bg-indigo-900/30 p-3 rounded-xl">
                  <Users className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Search and Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex-1 max-w-2xl relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-indigo-600 transition-colors" />
            <input 
              type="text"
              placeholder="Search candidates, jobs..." 
              className="w-full pl-12 h-14 text-lg rounded-2xl border-none shadow-sm focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/20 transition-all bg-white dark:bg-gray-900 dark:text-white"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="flex items-center space-x-3">
            <Button 
              variant={filterStatus === 'all' ? 'primary' : 'outline'} 
              size="sm"
              onClick={() => setFilterStatus('all')}
              className="rounded-full"
            >
              All
            </Button>
            <Button 
              variant={filterStatus === 'scheduled' ? 'primary' : 'outline'} 
              size="sm"
              onClick={() => setFilterStatus('scheduled')}
              className="rounded-full"
            >
              Scheduled
            </Button>
            <Button 
              variant={filterStatus === 'completed' ? 'primary' : 'outline'} 
              size="sm"
              onClick={() => setFilterStatus('completed')}
              className="rounded-full"
            >
              Completed
            </Button>
          </div>
        </div>

        {/* Interviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredInterviews.length > 0 ? (
            filteredInterviews.map((interview) => (
              <Card key={interview.interview_id} className="hover:shadow-lg transition-all group border-none shadow-sm dark:bg-gray-900 overflow-hidden flex flex-col">
                <div className="p-6 flex-1">
                  <div className="flex items-start justify-between mb-4">
                    <div className="bg-indigo-50 dark:bg-indigo-900/30 p-3 rounded-xl">
                      <Video className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    {getStatusBadge(interview.interview_status)}
                  </div>
                  
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 line-clamp-1">
                    {interview.student_name}
                  </h3>
                  
                  <div className="space-y-3 mb-6">
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Users className="w-4 h-4 mr-2 text-gray-400" />
                      <span className="line-clamp-1">{interview.job_title}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <BarChart3 className="w-4 h-4 mr-2 text-gray-400" />
                      <span>{interview.current_round}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                      <span>
                        {interview.scheduled_at 
                          ? new Date(interview.scheduled_at).toLocaleString('en-IN', { 
                              timeZone: 'Asia/Kolkata',
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })
                          : 'Not scheduled'}
                      </span>
                    </div>
                    {interview.overall_rating && (
                      <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                        <TrendingUp className="w-4 h-4 mr-2 text-gray-400" />
                        <span>Rating: {interview.overall_rating.toFixed(1)}/5</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4 bg-gray-50/50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Link href={`/dashboard/company/interviews/${interview.interview_id}`}>
                      <Button variant="ghost" size="sm" className="text-indigo-600 dark:text-indigo-400 font-semibold px-2">
                        Details
                      </Button>
                    </Link>
                    {interview.interview_status === 'scheduled' && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-amber-600 dark:text-amber-400 font-semibold px-2"
                        onClick={() => setDelegatingInterview(interview)}
                      >
                        Delegate
                      </Button>
                    )}
                  </div>
                  {interview.interview_status === 'completed' && !interview.overall_rating && (
                    <Link href={`/dashboard/company/interviews/${interview.interview_id}/evaluate`}>
                      <Button variant="outline" size="sm" className="rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition-all">
                        Evaluate
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </Link>
                  )}
                </div>
              </Card>
            ))
          ) : (
            <div className="col-span-full py-20 text-center">
              <div className="bg-gray-100 dark:bg-gray-800 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No interviews found</h3>
              <p className="text-gray-500 max-w-sm mx-auto">
                Schedule interviews from the applicants page to get started.
              </p>
            </div>
          )}
        </div>

        {/* Delegation Modal */}
        {delegatingInterview && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div 
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300"
              onClick={() => setDelegatingInterview(null)}
            />
            <Card className="relative w-full max-w-2xl bg-white dark:bg-gray-900 shadow-2xl border-none overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-4 duration-300">
              <div className="h-2 bg-amber-500 w-full" />
              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">Delegate Interview</h2>
                    <p className="text-gray-500 font-medium">Reassign this interview to another colleague.</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setDelegatingInterview(null)} className="rounded-full">
                    <XCircle className="w-6 h-6 text-gray-400" />
                  </Button>
                </div>

                <DelegateInterviewForm 
                  interviewId={delegatingInterview.interview_id}
                  candidateName={delegatingInterview.student_name}
                  onCancel={() => setDelegatingInterview(null)}
                  onSuccess={() => {
                    setDelegatingInterview(null);
                    fetchData();
                  }}
                />
              </div>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
