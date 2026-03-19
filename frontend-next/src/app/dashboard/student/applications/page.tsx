'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/components/ui/Button';
import { 
  Briefcase, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Calendar,
  ChevronRight,
  ExternalLink,
  MapPin,
  Building2
} from 'lucide-react';
import Link from 'next/link';

interface Application {
  id: number;
  job: {
    id: number;
    title: string;
    company_name: string;
  };
  status: string;
  applied_at: string;
  assessment?: {
    id: string;
    title: string;
    status: string;
    attempt_id?: string;
  };
}

export default function StudentApplicationsPage() {
  const { user, token, isAuthenticated } = useAuthStore();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchApplications = async () => {
      if (!isAuthenticated || !token) {
        return;
      }
      
      try {
        const response = await api.get('/student/applications/');
        setApplications(response.data);
      } catch (err) {
        console.error('Failed to fetch applications:', err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchApplications();
  }, [isAuthenticated, token]);

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'applied': return <Badge variant="default" className="bg-gray-100 text-gray-700 border-none px-3 py-1">Applied</Badge>;
      case 'under_review': return <Badge variant="default" className="bg-blue-100 text-blue-700 border-none px-3 py-1">Under Review</Badge>;
      case 'shortlisted': return <Badge variant="success" className="bg-emerald-100 text-emerald-700 border-none px-3 py-1">Shortlisted</Badge>;
      case 'assessment_pending': return <Badge variant="default" className="bg-amber-100 text-amber-700 border-none px-3 py-1">Assessment Pending</Badge>;
      case 'assessment_completed': return <Badge variant="success" className="bg-emerald-100 text-emerald-700 border-none px-3 py-1">Assessment Completed</Badge>;
      case 'interview_scheduled': return <Badge variant="success" className="bg-purple-100 text-purple-700 border-none px-3 py-1">Interview Scheduled</Badge>;
      case 'rejected': return <Badge variant="error" className="bg-rose-100 text-rose-700 border-none px-3 py-1">Rejected</Badge>;
      case 'offered': return <Badge variant="success" className="bg-emerald-100 text-emerald-700 border-none px-3 py-1">Offered</Badge>;
      default: return <Badge variant="outline" className="border-gray-200 text-gray-600 px-3 py-1">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-8">
          <div className="h-12 bg-gray-200 dark:bg-gray-800 rounded-xl max-w-2xl" />
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-gray-200 dark:bg-gray-800 rounded-xl" />
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">My Applications</h1>
          <p className="text-gray-500">Track the status of your job applications.</p>
        </div>

        <div className="space-y-4">
          {applications.length > 0 ? (
            applications.map((app) => (
              <Card key={app.id} className="group hover:shadow-md transition-all border-none shadow-sm dark:bg-gray-900 overflow-hidden">
                <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex items-center space-x-4">
                    <div className="bg-indigo-50 dark:bg-indigo-900/30 p-3 rounded-xl">
                      <Briefcase className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white group-hover:text-indigo-600 transition-colors">{app.job.title}</h3>
                      <p className="text-gray-500 font-medium flex items-center mt-1">
                        <Building2 className="w-4 h-4 mr-1.5 opacity-60" />
                        {app.job.company_name}
                      </p>
                      
                      {app.assessment && (
                        <div className="mt-3 p-3 rounded-xl bg-amber-50/50 dark:bg-amber-900/10 border border-amber-100/50 dark:border-amber-800/30 flex items-center justify-between gap-4">
                          <div className="flex items-center space-x-3">
                            <div className="p-2 bg-amber-100 dark:bg-amber-900/50 rounded-lg">
                              <CheckCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                            </div>
                            <div>
                              <p className="text-[10px] font-black text-amber-600 dark:text-amber-400 uppercase tracking-widest leading-none">Assigned Assessment</p>
                              <p className="text-sm font-bold text-gray-900 dark:text-white mt-1">{app.assessment.title}</p>
                            </div>
                          </div>
                          
                          {app.assessment.status === 'not_started' ? (
                            <Link href={`/dashboard/student/assessment/${app.assessment.id}?application_id=${app.id}`}>
                              <Button size="sm" className="bg-amber-600 hover:bg-amber-700 h-9 px-4 rounded-xl font-bold shadow-lg shadow-amber-200 dark:shadow-none transition-all active:scale-95">
                                Start Test
                              </Button>
                            </Link>
                          ) : (
                            <Badge className={cn(
                              "px-3 py-1 rounded-lg text-xs font-black uppercase tracking-widest",
                              app.assessment.status === 'completed' ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                            )}>
                              {app.assessment.status.replace('_', ' ')}
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:flex-col md:items-end md:justify-center gap-4">
                    <div className="flex flex-col items-end">
                      {getStatusBadge(app.status)}
                      <p className="text-xs text-gray-400 font-medium mt-2 flex items-center">
                        <Clock className="w-3.5 h-3.5 mr-1" />
                        Applied {new Date(app.applied_at).toLocaleDateString()}
                      </p>
                    </div>
                    <Link href={`/dashboard/student/jobs/${app.job.id}`}>
                      <Button variant="ghost" className="text-indigo-600 hover:bg-indigo-50 font-bold rounded-xl group/btn">
                        View Job
                        <ChevronRight className="w-4 h-4 ml-1 group-hover/btn:translate-x-1 transition-transform" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            ))
          ) : (
            <Card className="p-12 text-center border-dashed bg-transparent">
              <div className="bg-gray-100 dark:bg-gray-800 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Briefcase className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">No applications yet</h3>
              <p className="text-gray-500 mb-6 max-w-xs mx-auto">
                You haven&apos;t applied to any jobs yet. Start browsing the job board to find your next opportunity.
              </p>
              <Link href="/dashboard/student/jobs">
                <Button>Browse Jobs</Button>
              </Link>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
