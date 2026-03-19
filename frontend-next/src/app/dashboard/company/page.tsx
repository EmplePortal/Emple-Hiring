'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { PlusCircle, Users, Briefcase, TrendingUp, Calendar, ChevronRight } from 'lucide-react';
import Link from 'next/link';

interface JobPosting {
  id: number;
  title: string;
  type: string;
  applicants_count: number;
  status: string;
  deadline: string;
  created_at: string;
}

export default function CompanyDashboard() {
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const response = await api.get('/company/jobs/');
        setJobs(response.data);
      } catch (err) {
        console.error('Failed to fetch company jobs:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchJobs();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-gray-200 rounded-xl" />
            ))}
          </div>
          <div className="h-96 bg-gray-200 rounded-xl" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header with CTA */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Company Dashboard</h1>
            <p className="text-gray-500 dark:text-gray-400">Manage your active job postings and applicants.</p>
          </div>
          <Link href="/dashboard/company/jobs/create">
            <Button className="h-11 px-6 rounded-xl shadow-lg hover:shadow-indigo-100 transition-all">
              <PlusCircle className="w-5 h-5 mr-2" />
              Create New Job
            </Button>
          </Link>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatsCard 
            label="Active Job Postings" 
            value={jobs.filter(j => j.status === 'open').length} 
            icon={Briefcase} 
            trend="+2 this month"
          />
          <StatsCard 
            label="Total Applicants" 
            value={jobs.reduce((acc, job) => acc + (job.applicants_count || 0), 0)} 
            icon={Users} 
            color="text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20"
          />
          <StatsCard 
            label="Placement Success" 
            value="84%" 
            icon={TrendingUp} 
            color="text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20"
          />
        </div>

        {/* Active Job Postings Table/List */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Your Job Postings</CardTitle>
              <CardDescription>A summary of your current recruitment drives.</CardDescription>
            </div>
            <Link href="/dashboard/company/jobs">
              <Button variant="ghost" size="sm" className="text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20">View All</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {jobs.length === 0 ? (
              <div className="py-20 text-center space-y-4">
                <div className="w-16 h-16 bg-gray-50 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto text-gray-300 dark:text-gray-600">
                  <Briefcase className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">No job postings yet</h3>
                <p className="text-gray-500 dark:text-gray-400 max-w-sm mx-auto">Create your first job posting to start receiving applications from talented students.</p>
                <Link href="/dashboard/company/jobs/create" className="inline-block pt-2">
                  <Button variant="outline">Create New Job</Button>
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto -mx-6">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/50 dark:bg-gray-800/50 text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                      <th className="px-6 py-4 font-bold">Job Title</th>
                      <th className="px-6 py-4 font-bold">Status</th>
                      <th className="px-6 py-4 font-bold">Applicants</th>
                      <th className="px-6 py-4 font-bold">Deadline</th>
                      <th className="px-6 py-4 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {jobs.slice(0, 5).map((job) => (
                      <tr key={job.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                              <Briefcase className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-gray-900 dark:text-white">{job.title}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{(job.type || 'off_campus').replace('_', ' ')}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant={job.status === 'open' ? 'success' : 'outline'}>
                            {job.status === 'open' ? 'Active' : 'Closed'}
                          </Badge>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-2 text-sm font-medium text-gray-700">
                            <Users className="w-4 h-4 text-gray-400" />
                            <span>{job.applicants_count || 0}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-2 text-xs text-gray-500">
                            <Calendar className="w-4 h-4" />
                            <span>{job.deadline ? new Date(job.deadline).toLocaleDateString() : 'No deadline'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link href={`/dashboard/company/jobs/${job.id}`}>
                            <Button variant="ghost" size="sm" className="group-hover:text-indigo-600">
                              Manage <ChevronRight className="ml-1 w-4 h-4" />
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
          {jobs.length > 5 && (
            <CardFooter className="bg-gray-50/30 justify-center py-4">
              <Link href="/dashboard/company/jobs" className="text-sm font-semibold text-indigo-600 hover:underline">
                View all job postings
              </Link>
            </CardFooter>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
}
