'use client';

import React, { useEffect, useState, use } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { useRouter } from 'next/navigation';
import { 
  Building2, 
  MapPin, 
  IndianRupee, 
  Clock, 
  Briefcase, 
  ArrowLeft, 
  CheckCircle2, 
  Info, 
  Calendar,
  Users,
  ShieldCheck,
  Zap,
  CheckCircle
} from 'lucide-react';
import Link from 'next/link';

interface JobDetail {
  id: number;
  title: string;
  company_id: number;
  company_name: string;
  location: string;
  type: string;
  salary_range: string;
  deadline: string;
  description: string;
  status: string;
  requirements: string[];
  qualifications: {
    min_qualification: string;
    preferred_qualification: string;
  };
  assessment_id?: string;
}

export default function StudentJobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();
  const [job, setJob] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);

  useEffect(() => {
    const fetchJobDetail = async () => {
      if (!id || id === 'undefined') return;
      try {
        const response = await api.get(`/jobs/${id}/`);
        setJob(response.data);
        
        // Check if student has already applied - handle auth error gracefully
        try {
          const applications = await api.get('/student/applications/');
          const applied = applications.data.some((app: { job: { id: number } }) => app.job.id === Number(id));
          setHasApplied(applied);
        } catch (authErr: any) {
          if (authErr.response?.status === 401) {
            console.warn('Session expired or unauthorized for application check');
            // Interceptor will handle logout/redirect
          } else {
            throw authErr;
          }
        }
      } catch (err) {
        console.error('Failed to fetch job detail:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchJobDetail();
  }, [id]);

  const handleApply = async () => {
    setApplying(true);
    try {
      await api.post('/applications/', { job_id: Number(id) });
      setHasApplied(true);
      // Optional: Show success toast/modal
    } catch (err: unknown) {
      console.error('Failed to apply for job:', err);
      const message = err instanceof Error ? (err as any).response?.data?.detail : 'Failed to apply for this job.';
      alert(message || 'Failed to apply for this job.');
    } finally {
      setApplying(false);
    }
  };

  const handleTakeAssessment = () => {
    if (job?.assessment_id) {
      router.push(`/dashboard/student/assessment/${job.assessment_id}`);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-8">
          <div className="h-8 bg-gray-200 rounded-lg w-48" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 h-96 bg-gray-200 rounded-xl" />
            <div className="h-96 bg-gray-200 rounded-xl" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!job && !loading) {
    return (
      <DashboardLayout>
        <div className="py-20 text-center space-y-4">
          <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto text-gray-300">
            <Briefcase className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">Job not found</h3>
          <p className="text-gray-500 max-w-sm mx-auto">The job you are looking for might have been closed or removed.</p>
          <Button onClick={() => router.push('/dashboard/student/jobs')}>Back to Jobs</Button>
        </div>
      </DashboardLayout>
    );
  }

  if (!job) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Back Button */}
        <Button variant="ghost" size="sm" onClick={() => router.back()} className="group text-gray-500 hover:text-indigo-600">
          <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
          Back to Jobs
        </Button>

        {/* Job Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center space-x-6">
            <div className="w-20 h-20 rounded-2xl bg-indigo-50 flex items-center justify-center border border-indigo-100 text-indigo-600 shadow-sm">
              <Building2 className="w-10 h-10" />
            </div>
            <div className="space-y-1">
              <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">{job.title}</h1>
              <p className="text-lg font-semibold text-indigo-600">{job.company_name}</p>
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <div className="flex items-center space-x-1.5">
                  <MapPin className="w-4 h-4" />
                  <span>{job.location}</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <IndianRupee className="w-4 h-4" />
                  <span>{job.salary_range}</span>
                </div>
                <div className="flex items-center space-x-1.5 capitalize">
                  <Briefcase className="w-4 h-4" />
                  <span>{job.type.replace('_', ' ')}</span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            {hasApplied ? (
              <div className="flex flex-col space-y-2">
                <Button size="lg" className="h-14 px-8 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 shadow-none font-bold" disabled>
                  <CheckCircle2 className="w-5 h-5 mr-2" />
                  Applied Successfully
                </Button>
                {job.assessment_id && (
                  <Button size="lg" variant="primary" className="h-14 px-8 rounded-xl shadow-lg font-bold" onClick={handleTakeAssessment}>
                    <Zap className="w-5 h-5 mr-2" />
                    Take Assessment
                  </Button>
                )}
              </div>
            ) : (
              <Button size="lg" className="h-14 px-12 rounded-xl shadow-xl hover:shadow-indigo-100 transition-all font-bold text-lg" loading={applying} onClick={handleApply}>
                Apply Now <Zap className="ml-2 w-5 h-5" />
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-xl">Job Description</CardTitle>
              </CardHeader>
              <CardContent className="prose prose-indigo max-w-none text-gray-600 leading-relaxed">
                {job.description}
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-xl">Key Requirements</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(job.requirements || ['Excellent Communication Skills', 'Problem Solving Skills', 'Technical Proficiency']).map((req, i) => (
                    <li key={i} className="flex items-start space-x-3 text-sm text-gray-600">
                      <div className="mt-1 flex-shrink-0 w-5 h-5 rounded-full bg-emerald-50 flex items-center justify-center">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                      </div>
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar / Sidebar Info */}
          <div className="space-y-6">
            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Job Highlights</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
                  <div className="flex items-center space-x-3">
                    <Calendar className="w-5 h-5 text-gray-400" />
                    <span className="text-sm font-medium text-gray-600">Application Deadline</span>
                  </div>
                  <span className="text-sm font-bold text-gray-900">{new Date(job.deadline).toLocaleDateString()}</span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
                  <div className="flex items-center space-x-3">
                    <Users className="w-5 h-5 text-gray-400" />
                    <span className="text-sm font-medium text-gray-600">Total Applicants</span>
                  </div>
                  <span className="text-sm font-bold text-gray-900">124</span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
                  <div className="flex items-center space-x-3">
                    <Clock className="w-5 h-5 text-gray-400" />
                    <span className="text-sm font-medium text-gray-600">Response Rate</span>
                  </div>
                  <span className="text-sm font-bold text-indigo-600">Very High</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Eligibility Criteria</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-xl border border-amber-100 bg-amber-50/50">
                  <div className="flex items-center space-x-2 text-amber-700 font-bold text-sm mb-2">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Minimum Qualification</span>
                  </div>
                  <p className="text-sm text-amber-800 font-medium">{job.qualifications?.min_qualification || 'Bachelor\'s Degree in relevant field'}</p>
                </div>
                
                <div className="p-4 rounded-xl border border-indigo-100 bg-indigo-50/50">
                  <div className="flex items-center space-x-2 text-indigo-700 font-bold text-sm mb-2">
                    <Zap className="w-4 h-4" />
                    <span>Preferred Qualification</span>
                  </div>
                  <p className="text-sm text-indigo-800 font-medium">{job.qualifications?.preferred_qualification || 'Strong analytical and problem-solving skills'}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
