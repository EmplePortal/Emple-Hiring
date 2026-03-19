'use client';

import React, { useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { interviewService } from '@/services/interviewService';
import InterviewRoundsManager from '@/components/interviews/InterviewRoundsManager';
import { useRouter } from 'next/navigation';
import { ArrowLeft, PlusCircle, CheckCircle2, Info, Calendar, IndianRupee, MapPin, Briefcase } from 'lucide-react';
import { getErrorMessage } from '@/utils/error';

export default function CompanyJobCreatePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [assessments, setAssessments] = useState<{id: string, title: string}[]>([]);
  const [rounds, setRounds] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
    type: 'full_time',
    hiring_type: 'off_campus',
    salary_range: '',
    deadline: '',
    min_qualification: '',
    preferred_qualification: '',
    assessment_id: '',
  });

  React.useEffect(() => {
    const fetchAssessments = async () => {
      try {
        const response = await api.get('/assessment/');
        setAssessments(response.data);
      } catch (err) {
        console.error('Failed to fetch assessments:', err);
      }
    };
    fetchAssessments();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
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
        assessment_id: formData.assessment_id || null,
      };

      const response = await api.post('/company/jobs/', payload);
      const newJobId = response.data.id;

      // Create interview rounds if any were added
      if (rounds.length > 0 && newJobId) {
        console.log('Creating rounds for job:', newJobId, rounds);
        try {
          const roundPromises = rounds.map((round, index) => 
            interviewService.createRound({
              job_id: newJobId,
              round_name: round.round_name,
              round_type: round.round_type as any,
              round_order: round.round_order || (index + 1),
              duration_minutes: round.duration_minutes || 60,
              description: round.description || ''
            })
          );
          await Promise.all(roundPromises);
          console.log('Rounds created successfully');
        } catch (roundError) {
          console.error('Failed to create interview rounds:', roundError);
          // We don't want to fail the whole job creation if rounds fail, 
          // but we should probably alert the user.
          setError('Job created, but failed to save interview rounds. You can add them later in job details.');
          return; // Stop here so we don't redirect yet if there was an error
        }
      }

      router.push('/dashboard/company');
    } catch (err: any) {
      setError(getErrorMessage(err) || 'Failed to create job posting.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8 max-w-4xl mx-auto">
        {/* Back Button */}
        <Button variant="ghost" size="sm" onClick={() => router.back()} className="group text-gray-500 hover:text-indigo-600">
          <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
          Back to Dashboard
        </Button>

        {/* Header */}
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Post a New Job</h1>
          <p className="text-gray-500">Reach out to top talent across all registered colleges.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-8">
            {/* Basic Info */}
            <Card className="border-none shadow-sm overflow-hidden">
              <div className="h-2 bg-indigo-600 w-full" />
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Briefcase className="w-5 h-5 text-indigo-600" />
                  <span>Job Information</span>
                </CardTitle>
                <CardDescription>The core details about the role you are hiring for.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <Input
                  label="Job Title"
                  placeholder="e.g. Senior Software Engineer"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input
                    label="Location"
                    placeholder="e.g. Remote, Bangalore, India"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    required
                  />
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-gray-700">Job Type</label>
                    <select
                      className="flex h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      required
                    >
                      <option value="full_time">Full-time</option>
                      <option value="internship">Internship</option>
                      <option value="contract">Contract</option>
                      <option value="part_time">Part-time</option>
                    </select>
                  </div>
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
                    placeholder="e.g. ₹12L - ₹18L per annum"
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
                  <label className="text-sm font-medium text-gray-700">Link Assessment (Optional)</label>
                  <select
                    className="flex h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={formData.assessment_id}
                    onChange={(e) => setFormData({ ...formData, assessment_id: e.target.value })}
                  >
                    <option value="">No Assessment</option>
                    {assessments.map(a => (
                      <option key={a.id} value={a.id}>{a.title}</option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-400">If linked, students must complete this assessment after applying.</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Job Description</label>
                  <textarea
                    className="flex min-h-[120px] w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="Detailed description of the role, responsibilities, and team..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    required
                  />
                </div>
              </CardContent>
            </Card>

            {/* Interview Rounds */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                  <Calendar className="w-6 h-6 text-indigo-600" />
                  Interview Rounds (Optional)
                </h2>
              </div>
              <p className="text-gray-500 text-sm">
                Define your interview process now or skip this step and add rounds later from the job details page.
              </p>
              <InterviewRoundsManager onRoundsChange={setRounds} />
            </div>

            {/* Qualifications */}
            <Card className="border-none shadow-sm overflow-hidden">
              <div className="h-2 bg-emerald-600 w-full" />
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Requirements & Qualifications</span>
                </CardTitle>
                <CardDescription>Specify the eligibility criteria for applicants.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <Input
                  label="Minimum Qualification"
                  placeholder="e.g. B.Tech/B.E in Computer Science or related field"
                  value={formData.min_qualification}
                  onChange={(e) => setFormData({ ...formData, min_qualification: e.target.value })}
                  required
                />
                <Input
                  label="Preferred Qualification"
                  placeholder="e.g. Experience with React, Node.js and AWS Cloud"
                  value={formData.preferred_qualification}
                  onChange={(e) => setFormData({ ...formData, preferred_qualification: e.target.value })}
                  required
                />
              </CardContent>
              <CardFooter className="bg-gray-50/50 flex flex-col space-y-4 pt-6">
                {error && <p className="text-sm font-medium text-red-500 text-center">{error}</p>}
                <Button type="submit" className="w-full h-12 rounded-xl font-bold shadow-lg" loading={loading}>
                  Launch Job Posting
                </Button>
              </CardFooter>
            </Card>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}

