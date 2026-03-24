'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { 
  Briefcase, 
  Search, 
  Filter, 
  PlusCircle, 
  Calendar, 
  Users, 
  Clock, 
  ChevronRight,
  MoreVertical,
  MapPin,
  Building2,
  Download
} from 'lucide-react';
import Link from 'next/link';

interface Job {
  id: number;
  title: string;
  type?: string;
  hiring_type: string;
  applicants_count: number;
  is_active: boolean;
  status: string;
  deadline: string;
  application_end_date: string;
}

export default function CompanyJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [exportingAll, setExportingAll] = useState(false);

  const handleExportAll = async () => {
    setExportingAll(true);
    try {
      const response = await api.get('/company/applicants/export/', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'all_applicants.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert('Failed to export all applicants.');
    } finally {
      setExportingAll(false);
    }
  };

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const response = await api.get('/company/jobs/');
        setJobs(response.data);
      } catch (err) {
        console.error('Failed to fetch jobs:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchJobs();
  }, []);

  const filteredJobs = jobs.filter(job => 
    job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.hiring_type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-8">
          <div className="h-12 bg-gray-200 dark:bg-gray-800 rounded-xl max-w-2xl" />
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
        {/* Header and Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex-1 max-w-2xl relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-indigo-600 transition-colors" />
            <input 
              type="text"
              placeholder="Search job titles, keywords..." 
              className="w-full pl-12 h-14 text-lg rounded-2xl border-none shadow-sm focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/20 transition-all bg-white dark:bg-gray-900 dark:text-white"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Link href="/dashboard/company/jobs/create">
            <Button size="lg" className="h-14 px-8 rounded-2xl shadow-lg hover:shadow-indigo-100 dark:hover:shadow-none transition-all">
              <PlusCircle className="w-5 h-5 mr-2" />
              Post New Job
            </Button>
          </Link>
          <Button size="lg" variant="outline" onClick={handleExportAll} loading={exportingAll}
            className="h-14 px-8 rounded-2xl transition-all">
            <Download className="w-5 h-5 mr-2" />
            Master Excel
          </Button>
        </div>

        {/* Jobs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredJobs.length > 0 ? (
            filteredJobs.map((job) => (
              <Card key={job.id} className="hover:shadow-lg transition-all group border-none shadow-sm dark:bg-gray-900 overflow-hidden flex flex-col">
                <div className="p-6 flex-1">
                  <div className="flex items-start justify-between mb-4">
                    <div className="bg-indigo-50 dark:bg-indigo-900/30 p-3 rounded-xl">
                      <Briefcase className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <Badge variant={job.status === 'open' ? 'success' : 'outline'}>
                      {job.status === 'open' ? 'Active' : 'Closed'}
                    </Badge>
                  </div>
                  
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 line-clamp-1">
                    {job.title}
                  </h3>
                  
                  <div className="space-y-3 mb-6">
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 capitalize">
                      <Clock className="w-4 h-4 mr-2 text-gray-400" />
                      <span>{(job.type || job.hiring_type || 'off_campus').replace('_', ' ')}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Users className="w-4 h-4 mr-2 text-gray-400" />
                      <span>{job.applicants_count || 0} Applicants</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                      <span>Ends: {job.deadline ? new Date(job.deadline).toLocaleDateString() : 'No deadline'}</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-gray-50/50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                  <Link href={`/dashboard/company/jobs/${job.id}`}>
                    <Button variant="ghost" size="sm" className="text-indigo-600 dark:text-indigo-400 font-semibold">
                      Edit Details
                    </Button>
                  </Link>
                  <Link href={`/dashboard/company/jobs/${job.id}/applicants`}>
                    <Button variant="outline" size="sm" className="rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition-all">
                      View Applicants
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </div>
              </Card>
            ))
          ) : (
            <div className="col-span-full py-20 text-center">
              <div className="bg-gray-100 dark:bg-gray-800 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Briefcase className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No jobs found</h3>
              <p className="text-gray-500 max-w-sm mx-auto">
                Try adjusting your search query or post a new job opening to get started.
              </p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
