'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { 
  Calendar, 
  Search, 
  Clock, 
  Video,
  CheckCircle,
  AlertCircle,
  Building2,
  Users,
  GraduationCap,
  TrendingUp,
  BarChart3
} from 'lucide-react';

interface Interview {
  id: number;
  application_id: number;
  scheduled_at: string;
  duration_minutes: number;
  mode: string;
  status: string;
  application?: {
    student?: {
      user: {
        full_name: string;
      };
      college?: {
        name: string;
      };
    };
    job?: {
      title: string;
      company: {
        name: string;
      };
    };
  };
}

export default function AdminInterviewsPage() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    fetchInterviews();
  }, []);

  const fetchInterviews = async () => {
    try {
      // Admin can see all interviews across the platform
      const response = await api.get('/interviews/');
      setInterviews(response.data);
    } catch (error) {
      console.error('Failed to fetch interviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredInterviews = interviews.filter(interview => {
    const studentName = interview.application?.student?.user?.full_name || '';
    const companyName = interview.application?.job?.company?.name || '';
    const jobTitle = interview.application?.job?.title || '';

    const matchesSearch = 
      studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      jobTitle.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || interview.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: interviews.length,
    scheduled: interviews.filter(i => i.status === 'scheduled').length,
    completed: interviews.filter(i => i.status === 'completed').length,
    cancelled: interviews.filter(i => i.status === 'cancelled' || i.status === 'no_show').length,
  };

  const getStatusConfig = (status: string) => {
    const config: Record<string, { variant: 'success' | 'warning' | 'error' | 'default', icon: any }> = {
      scheduled: { variant: 'default', icon: Clock },
      in_progress: { variant: 'warning', icon: Video },
      completed: { variant: 'success', icon: CheckCircle },
      cancelled: { variant: 'error', icon: AlertCircle },
      no_show: { variant: 'error', icon: AlertCircle },
    };
    return config[status] || config.scheduled;
  };

  const getModeLabel = (mode: string) => {
    const labels: Record<string, string> = {
      google_meet: 'Google Meet',
      zoom: 'Zoom',
      built_in: 'Built-in',
      in_person: 'In Person',
    };
    return labels[mode] || mode;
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
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
            Interview Management
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Monitor all interviews across the platform
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="p-6 border-none shadow-sm dark:bg-gray-900">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Interviews</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
              </div>
              <div className="bg-indigo-50 dark:bg-indigo-900/30 p-3 rounded-xl">
                <BarChart3 className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
              </div>
            </div>
          </Card>
          <Card className="p-6 border-none shadow-sm dark:bg-gray-900">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Scheduled</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.scheduled}</p>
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
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.completed}</p>
              </div>
              <div className="bg-green-50 dark:bg-green-900/30 p-3 rounded-xl">
                <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </Card>
          <Card className="p-6 border-none shadow-sm dark:bg-gray-900">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Cancelled</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.cancelled}</p>
              </div>
              <div className="bg-red-50 dark:bg-red-900/30 p-3 rounded-xl">
                <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
            </div>
          </Card>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex-1 max-w-2xl relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-indigo-600 transition-colors" />
            <input 
              type="text"
              placeholder="Search by student, company, or job..." 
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
            filteredInterviews.map((interview) => {
              const statusConfig = getStatusConfig(interview.status);
              const StatusIcon = statusConfig.icon;
              const studentName = interview.application?.student?.user?.full_name;
              const companyName = interview.application?.job?.company?.name;
              const jobTitle = interview.application?.job?.title;
              const collegeName = interview.application?.student?.college?.name;

              return (
                <Card key={interview.id} className="hover:shadow-lg transition-all border-none shadow-sm dark:bg-gray-900 overflow-hidden flex flex-col">
                  <div className="p-6 flex-1">
                    <div className="flex items-start justify-between mb-4">
                      <div className="bg-indigo-50 dark:bg-indigo-900/30 p-3 rounded-xl">
                        <Video className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                      </div>
                      <Badge variant={statusConfig.variant} className="flex items-center gap-1">
                        <StatusIcon className="w-3 h-3" />
                        {interview.status}
                      </Badge>
                    </div>
                    
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 line-clamp-1">
                      {jobTitle || `Interview #${interview.id}`}
                    </h3>
                    
                    <div className="space-y-3 mb-6">
                      {studentName && (
                        <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                          <Users className="w-4 h-4 mr-2 text-gray-400" />
                          <span className="line-clamp-1">{studentName}</span>
                        </div>
                      )}
                      {companyName && (
                        <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                          <Building2 className="w-4 h-4 mr-2 text-gray-400" />
                          <span className="line-clamp-1">{companyName}</span>
                        </div>
                      )}
                      {collegeName && (
                        <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                          <GraduationCap className="w-4 h-4 mr-2 text-gray-400" />
                          <span className="line-clamp-1">{collegeName}</span>
                        </div>
                      )}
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
                    </div>
                  </div>

                  <div className="p-4 bg-gray-50/50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800">
                    <Button variant="ghost" size="sm" className="w-full text-indigo-600 dark:text-indigo-400 font-semibold">
                      View Details
                    </Button>
                  </div>
                </Card>
              );
            })
          ) : (
            <div className="col-span-full py-20 text-center">
              <div className="bg-gray-100 dark:bg-gray-800 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No interviews found</h3>
              <p className="text-gray-500 max-w-sm mx-auto">
                {filterStatus !== 'all' 
                  ? `No ${filterStatus} interviews at the moment.`
                  : 'Interviews will appear here once companies start scheduling them.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
