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
  Building2, 
  Calendar, 
  Users, 
  Clock, 
  ChevronRight,
  ExternalLink,
  MapPin,
  PlusCircle,
  X,
  Plus
} from 'lucide-react';
import Link from 'next/link';

interface Job {
  id: number;
  title: string;
  company_name: string;
  hiring_type: string;
  application_end_date: string;
  is_active: boolean;
  applicants_count?: number;
}

export default function CollegeJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Schedule Drive Modal State
  const [showDriveModal, setShowDriveModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [scheduling, setScheduling] = useState(false);
  const [driveForm, setDriveForm] = useState({
    title: '',
    description: '',
    drive_date: ''
  });

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const response = await api.get('/college/jobs');
        setJobs(response.data);
      } catch (err) {
        console.error('Failed to fetch jobs:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchJobs();
  }, []);

  const handleScheduleDrive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;
    
    setScheduling(true);
    try {
      await api.post('/college/drives', {
        job_id: selectedJob.id,
        title: driveForm.title,
        description: driveForm.description,
        drive_date: new Date(driveForm.drive_date).toISOString(),
        college_id: 0 // Backend will use current college
      });
      alert('Placement drive requested successfully!');
      setShowDriveModal(false);
      setDriveForm({ title: '', description: '', drive_date: '' });
    } catch (err) { 
      console.error('Failed to schedule drive:', err);
      alert('Failed to schedule drive. Please try again.');
    } finally {
      setScheduling(false);
    }
  };

  const openDriveModal = (job: Job) => {
    setSelectedJob(job);
    setDriveForm({
      ...driveForm,
      title: `Placement Drive for ${job.title} - ${job.company_name}`
    });
    setShowDriveModal(true);
  };

  const filteredJobs = jobs.filter(job => 
    job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.company_name.toLowerCase().includes(searchQuery.toLowerCase())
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
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex-1 max-w-2xl relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-indigo-600 transition-colors" />
            <input 
              type="text"
              placeholder="Search jobs by title or company..." 
              className="w-full pl-12 h-14 text-lg rounded-2xl border-none shadow-sm focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/20 transition-all bg-white dark:bg-gray-900 dark:text-white"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Button variant="outline" className="h-14 px-6 rounded-2xl">
            <Filter className="w-5 h-5 mr-2" />
            All Industries
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredJobs.length > 0 ? (
            filteredJobs.map((job) => (
              <Card key={job.id} className="hover:shadow-lg transition-all group border-none shadow-sm dark:bg-gray-900 overflow-hidden flex flex-col">
                <div className="p-6 flex-1">
                  <div className="flex items-start justify-between mb-4">
                    <div className="bg-indigo-50 dark:bg-indigo-900/30 p-3 rounded-xl">
                      <Building2 className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <Badge variant={job.is_active ? 'success' : 'outline'}>
                      {job.is_active ? 'Active' : 'Expired'}
                    </Badge>
                  </div>
                  
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1 line-clamp-1">{job.title}</h3>
                  <p className="text-indigo-600 dark:text-indigo-400 font-semibold mb-4 text-sm">{job.company_name}</p>
                  
                  <div className="space-y-3 mb-6">
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Clock className="w-4 h-4 mr-2 text-gray-400" />
                      <span>{job.hiring_type}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Users className="w-4 h-4 mr-2 text-gray-400" />
                      <span>{job.applicants_count || 0} Students applied</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                      <span>Ends: {new Date(job.application_end_date).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-gray-50/50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                  <Link href={`/dashboard/college/jobs/${job.id}`}>
                    <Button variant="ghost" size="sm" className="text-indigo-600 dark:text-indigo-400 font-semibold">
                      Job Details
                    </Button>
                  </Link>
                  <div className="flex items-center space-x-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="rounded-lg text-indigo-600 border-indigo-200 hover:bg-indigo-50"
                      onClick={() => openDriveModal(job)}
                    >
                      <Calendar className="w-4 h-4 mr-1" />
                      Drive
                    </Button>
                    <Link href={`/dashboard/college/jobs/${job.id}/stats`}>
                      <Button variant="outline" size="sm" className="rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition-all">
                        Stats
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            ))
          ) : (
            <div className="col-span-full py-20 text-center">
              <div className="bg-gray-100 dark:bg-gray-800 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Briefcase className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No jobs posted yet</h3>
              <p className="text-gray-500 max-w-sm mx-auto">
                Jobs posted by companies for your college will appear here.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Schedule Drive Modal */}
      {showDriveModal && selectedJob && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between sticky top-0 bg-white dark:bg-gray-900">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Schedule Placement Drive</h2>
                <p className="text-sm text-gray-500 mt-1">{selectedJob.company_name}</p>
              </div>
              <button
                onClick={() => setShowDriveModal(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleScheduleDrive} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Drive Title
                </label>
                <input
                  type="text"
                  required
                  value={driveForm.title}
                  onChange={(e) => setDriveForm({ ...driveForm, title: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Drive Date
                </label>
                <input
                  type="date"
                  required
                  value={driveForm.drive_date}
                  onChange={(e) => setDriveForm({ ...driveForm, drive_date: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description / Notes
                </label>
                <textarea
                  rows={4}
                  value={driveForm.description}
                  onChange={(e) => setDriveForm({ ...driveForm, description: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                  placeholder="Additional details about the drive..."
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowDriveModal(false)}
                  disabled={scheduling}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  loading={scheduling}
                  className="bg-indigo-600 hover:bg-indigo-700"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Request Drive
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
