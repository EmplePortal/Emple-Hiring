'use client';

import React, { useEffect, useState, use } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import InterviewRoundsManager from '@/components/interviews/InterviewRoundsManager';
import { api } from '@/services/api';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Briefcase, MapPin, Download, Users, Calendar } from 'lucide-react';
import { getErrorMessage } from '@/utils/error';

export default function CompanyJobEditPage({ params }: { params: Promise<{ job_id: string }> }) {
  const resolvedParams = use(params);
  const jobId = resolvedParams.job_id;
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
    salary_range: '',
    min_qualification: '',
    preferred_qualification: '',
    hiring_type: 'off_campus',
    deadline: '',
  });

  useEffect(() => {
    const fetchJob = async () => {
      try {
        const response = await api.get(`/company/jobs/${jobId}/`);
        const job = response.data;
        setFormData({
          title: job.title || '',
          description: job.description || '',
          location: job.location || '',
          salary_range: job.salary_range || '',
          min_qualification: job.min_qualification || '',
          preferred_qualification: job.preferred_qualification || '',
          hiring_type: job.hiring_type || 'off_campus',
          deadline: job.application_end_date ? job.application_end_date.split('T')[0] : '',
        });
      } catch (err) {
        console.error('Failed to fetch job:', err);
        setError('Failed to load job details');
      } finally {
        setLoading(false);
      }
    };
    fetchJob();
  }, [jobId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const payload = {
        title: formData.title,
        description: formData.description,
        location: formData.location,
        salary_range: formData.salary_range,
        min_qualification: formData.min_qualification,
        preferred_qualification: formData.preferred_qualification,
        hiring_type: formData.hiring_type,
        application_end_date: formData.deadline ? new Date(formData.deadline).toISOString() : null,
      };

      await api.put(`/company/jobs/${jobId}/`, payload);
      router.push('/dashboard/company');
    } catch (err: any) {
      setError(getErrorMessage(err) || 'Failed to update job posting.');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get(`/company/jobs/${jobId}/export-applicants/`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `applicants_job_${jobId}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Failed to export applicants:', err);
      alert('Failed to export applicants');
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-8 max-w-4xl mx-auto">
          <div className="h-10 w-32 bg-gray-200 rounded-lg" />
          <div className="h-64 bg-gray-200 rounded-2xl" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8 max-w-4xl mx-auto">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => router.back()} className="group text-gray-500 hover:text-indigo-600">
            <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
            Back
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport} className="text-indigo-600 border-indigo-100 hover:bg-indigo-50">
            <Download className="w-4 h-4 mr-2" />
            Export Applicants to Excel
          </Button>
        </div>

        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Edit Job Posting</h1>
          <p className="text-gray-500">Update the details for your recruitment drive.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-8">
            <Card className="border-none shadow-sm overflow-hidden">
              <div className="h-2 bg-indigo-600 w-full" />
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Briefcase className="w-5 h-5 text-indigo-600" />
                  <span>Job Information</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <Input
                  label="Job Title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input
                    label="Location"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    required
                  />
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-gray-700">Hiring Context</label>
                    <select
                      className="flex h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={formData.hiring_type}
                      onChange={(e) => setFormData({ ...formData, hiring_type: e.target.value })}
                      required
                    >
                      <option value="off_campus">Off Campus</option>
                      <option value="on_campus">On Campus</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input
                    label="Salary Range"
                    value={formData.salary_range}
                    onChange={(e) => setFormData({ ...formData, salary_range: e.target.value })}
                    required
                  />
                  <Input
                    label="Application Deadline"
                    type="date"
                    value={formData.deadline}
                    onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Job Description</label>
                  <textarea
                    className="flex min-h-[120px] w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    required
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm overflow-hidden">
              <div className="h-2 bg-emerald-600 w-full" />
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Requirements & Qualifications</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <Input
                  label="Minimum Qualification"
                  value={formData.min_qualification}
                  onChange={(e) => setFormData({ ...formData, min_qualification: e.target.value })}
                  required
                />
                <Input
                  label="Preferred Qualification"
                  value={formData.preferred_qualification}
                  onChange={(e) => setFormData({ ...formData, preferred_qualification: e.target.value })}
                  required
                />
              </CardContent>
              <CardFooter className="bg-gray-50/50 flex flex-col space-y-4 pt-6">
                {error && <p className="text-sm font-medium text-red-500 text-center">{error}</p>}
                <Button type="submit" className="w-full h-12 rounded-xl font-bold shadow-lg" loading={saving}>
                  Update Job Posting
                </Button>
              </CardFooter>
            </Card>
          </div>
        </form>

        {/* Interview Rounds Manager */}
        <div className="pb-8">
          <div className="mb-4">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-6 h-6 text-indigo-600" />
              Interview Rounds
            </h2>
            <p className="text-gray-500 dark:text-gray-400">
              Configure interview rounds for this job. These rounds will be available when scheduling interviews.
            </p>
          </div>
          <InterviewRoundsManager jobId={parseInt(jobId)} />
        </div>
      </div>
    </DashboardLayout>
  );
}
