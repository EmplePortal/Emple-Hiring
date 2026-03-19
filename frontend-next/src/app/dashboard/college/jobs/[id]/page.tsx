'use client';

import React, { useEffect, useState, use } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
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
  Calendar,
  ShieldCheck,
  Zap,
  CheckCircle
} from 'lucide-react';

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
}

export default function CollegeJobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();
  const [job, setJob] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchJobDetail = async () => {
      if (!id || id === 'undefined') return;
      try {
        const response = await api.get(`/jobs/${id}`);
        setJob(response.data);
      } catch (err) {
        console.error('Failed to fetch job detail:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchJobDetail();
  }, [id]);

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

  if (!job) {
    return (
      <DashboardLayout>
        <div className="py-20 text-center space-y-4">
          <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto text-gray-300">
            <Briefcase className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">Job not found</h3>
          <Button onClick={() => router.push('/dashboard/college/jobs')}>Back to Jobs</Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <Button variant="ghost" size="sm" onClick={() => router.back()} className="group text-gray-500 hover:text-indigo-600">
          <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
          Back to Jobs
        </Button>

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
                <div className="flex items-center space-x-1.5 capitalize">
                  <Briefcase className="w-4 h-4" />
                  <span>{job.type.replace('_', ' ')}</span>
                </div>
              </div>
            </div>
          </div>
          <Badge variant={job.status === 'open' ? 'success' : 'outline'} className="text-lg px-4 py-1">
            {job.status === 'open' ? 'Active' : 'Closed'}
          </Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Card className="border-none shadow-sm">
              <CardHeader><CardTitle className="text-xl">Job Description</CardTitle></CardHeader>
              <CardContent className="prose prose-indigo max-w-none text-gray-600 leading-relaxed">
                {job.description}
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardHeader><CardTitle className="text-xl">Requirements</CardTitle></CardHeader>
              <CardContent>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {job.requirements.map((req, i) => (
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

          <div className="space-y-6">
            <Card className="border-none shadow-sm">
              <CardHeader><CardTitle className="text-lg">Details</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between p-3 rounded-xl bg-gray-50 text-sm">
                  <span className="text-gray-500">Deadline</span>
                  <span className="font-bold">{new Date(job.deadline).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between p-3 rounded-xl bg-gray-50 text-sm">
                  <span className="text-gray-500">Salary Range</span>
                  <span className="font-bold">{job.salary_range}</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardHeader><CardTitle className="text-lg">Eligibility</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-xl border border-amber-100 bg-amber-50/50">
                  <p className="text-xs font-bold text-amber-700 mb-1 uppercase">Minimum</p>
                  <p className="text-sm font-medium">{job.qualifications.min_qualification}</p>
                </div>
                <div className="p-4 rounded-xl border border-indigo-100 bg-indigo-50/50">
                  <p className="text-xs font-bold text-indigo-700 mb-1 uppercase">Preferred</p>
                  <p className="text-sm font-medium">{job.qualifications.preferred_qualification}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
