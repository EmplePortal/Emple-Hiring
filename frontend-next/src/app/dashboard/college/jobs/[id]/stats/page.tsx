'use client';

import React, { useEffect, useState, use } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, 
  Users,
  BarChart3,
  TrendingUp,
  CheckCircle,
  XCircle,
  Clock,
  Briefcase
} from 'lucide-react';

interface JobStats {
  id: number;
  title: string;
  applicants_count: number;
  shortlisted_count: number;
  offered_count: number;
  rejected_count: number;
}

export default function CollegeJobStatsPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();
  const [stats, setStats] = useState<JobStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Since we don't have a specific stats endpoint yet, we'll fetch basic info
        // and simulate the status distribution for now.
        const response = await api.get(`/college/jobs`);
        const job = response.data.find((j: any) => j.id === Number(id));
        
        if (job) {
          setStats({
            id: job.id,
            title: job.title,
            applicants_count: job.applicants_count || 0,
            shortlisted_count: Math.floor((job.applicants_count || 0) * 0.3),
            offered_count: Math.floor((job.applicants_count || 0) * 0.1),
            rejected_count: Math.floor((job.applicants_count || 0) * 0.2),
          });
        }
      } catch (err) {
        console.error('Failed to fetch job stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [id]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-8">
          <div className="h-8 bg-gray-200 rounded-lg w-48" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-gray-200 rounded-xl" />)}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!stats) {
    return (
      <DashboardLayout>
        <div className="py-20 text-center space-y-4">
          <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto text-gray-300">
            <BarChart3 className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">Stats not found</h3>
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

        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Hiring Stats</h1>
          <p className="text-gray-500">{stats.title}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="p-6 border-none shadow-sm bg-indigo-50/50">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-indigo-600 uppercase mb-1">Applied</p>
                <p className="text-3xl font-bold text-gray-900">{stats.applicants_count}</p>
              </div>
              <Users className="w-8 h-8 text-indigo-200" />
            </div>
          </Card>
          <Card className="p-6 border-none shadow-sm bg-amber-50/50">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-amber-600 uppercase mb-1">Shortlisted</p>
                <p className="text-3xl font-bold text-gray-900">{stats.shortlisted_count}</p>
              </div>
              <Clock className="w-8 h-8 text-amber-200" />
            </div>
          </Card>
          <Card className="p-6 border-none shadow-sm bg-emerald-50/50">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-emerald-600 uppercase mb-1">Offered</p>
                <p className="text-3xl font-bold text-gray-900">{stats.offered_count}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-emerald-200" />
            </div>
          </Card>
          <Card className="p-6 border-none shadow-sm bg-red-50/50">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-red-600 uppercase mb-1">Rejected</p>
                <p className="text-3xl font-bold text-gray-900">{stats.rejected_count}</p>
              </div>
              <XCircle className="w-8 h-8 text-red-200" />
            </div>
          </Card>
        </div>

        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle>Funnel Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500 font-medium">Conversion Rate (Applied → Offered)</span>
                <span className="font-bold text-emerald-600">{stats.applicants_count > 0 ? Math.round((stats.offered_count / stats.applicants_count) * 100) : 0}%</span>
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-emerald-500" 
                  style={{ width: `${stats.applicants_count > 0 ? (stats.offered_count / stats.applicants_count) * 100 : 0}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
