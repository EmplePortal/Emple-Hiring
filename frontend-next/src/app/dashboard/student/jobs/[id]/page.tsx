'use client';

import { useEffect, useState, use } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { useRouter } from 'next/navigation';
import {
  Building2, MapPin, IndianRupee, Clock, Briefcase, ArrowLeft,
  CheckCircle2, Calendar, ShieldCheck, Zap, CheckCircle,
  FileText, X, Upload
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
  qualifications: { min_qualification: string; preferred_qualification: string };
  assessment_id?: string;
}

interface Resume {
  id: string;
  name: string;
  url: string;
  uploaded_at: string;
}

export default function StudentJobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();
  const [job, setJob] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [loadingResumes, setLoadingResumes] = useState(false);

  useEffect(() => {
    const fetchJobDetail = async () => {
      if (!id || id === 'undefined') return;
      try {
        const response = await api.get(`/jobs/${id}/`);
        setJob(response.data);
        try {
          const applications = await api.get('/student/applications/');
          const applied = applications.data.some((app: { job: { id: number } }) => app.job.id === Number(id));
          setHasApplied(applied);
        } catch (authErr: any) {
          if (authErr.response?.status !== 401) throw authErr;
        }
      } catch (err) {
        console.error('Failed to fetch job detail:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchJobDetail();
  }, [id]);

  const openApplyModal = async () => {
    setLoadingResumes(true);
    setShowResumeModal(true);
    try {
      const res = await api.get('/student/resumes/');
      setResumes(res.data || []);
      if (res.data?.length > 0) setSelectedResumeId(res.data[0].id);
    } catch { /* ignore */ } finally {
      setLoadingResumes(false);
    }
  };

  const handleApply = async () => {
    const selectedResume = resumes.find(r => r.id === selectedResumeId);
    setApplying(true);
    try {
      await api.post('/applications/', {
        job_id: Number(id),
        resume_url: selectedResume?.url || null,
      });
      setHasApplied(true);
      setShowResumeModal(false);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to apply for this job.');
    } finally {
      setApplying(false);
    }
  };

  const handleTakeAssessment = () => {
    if (job?.assessment_id) router.push(`/dashboard/student/assessment/${job.assessment_id}`);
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

  if (!job) return (
    <DashboardLayout>
      <div className="py-20 text-center space-y-4">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto text-gray-300">
          <Briefcase className="w-10 h-10" />
        </div>
        <h3 className="text-xl font-bold">Job not found</h3>
        <Button onClick={() => router.push('/dashboard/student/jobs')}>Back to Jobs</Button>
      </div>
    </DashboardLayout>
  );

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
                <div className="flex items-center space-x-1.5"><MapPin className="w-4 h-4" /><span>{job.location}</span></div>
                <div className="flex items-center space-x-1.5"><IndianRupee className="w-4 h-4" /><span>{job.salary_range}</span></div>
                <div className="flex items-center space-x-1.5 capitalize"><Briefcase className="w-4 h-4" /><span>{job.type?.replace('_', ' ')}</span></div>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            {hasApplied ? (
              <div className="flex flex-col space-y-2">
                <Button size="lg" className="h-14 px-8 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 shadow-none font-bold" disabled>
                  <CheckCircle2 className="w-5 h-5 mr-2" />Applied Successfully
                </Button>
                {job.assessment_id && (
                  <Button size="lg" variant="primary" className="h-14 px-8 rounded-xl shadow-lg font-bold" onClick={handleTakeAssessment}>
                    <Zap className="w-5 h-5 mr-2" />Take Assessment
                  </Button>
                )}
              </div>
            ) : (
              <Button size="lg" className="h-14 px-12 rounded-xl shadow-xl font-bold text-lg" onClick={openApplyModal}>
                Apply Now <Zap className="ml-2 w-5 h-5" />
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Card className="border-none shadow-sm">
              <CardHeader><CardTitle className="text-xl">Job Description</CardTitle></CardHeader>
              <CardContent className="prose prose-indigo max-w-none text-gray-600 leading-relaxed">{job.description}</CardContent>
            </Card>
            <Card className="border-none shadow-sm">
              <CardHeader><CardTitle className="text-xl">Key Requirements</CardTitle></CardHeader>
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
          <div className="space-y-6">
            <Card className="border-none shadow-sm">
              <CardHeader><CardTitle className="text-lg">Job Highlights</CardTitle></CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
                  <div className="flex items-center space-x-3"><Calendar className="w-5 h-5 text-gray-400" /><span className="text-sm font-medium text-gray-600">Application Deadline</span></div>
                  <span className="text-sm font-bold text-gray-900">{new Date(job.deadline).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
                  <div className="flex items-center space-x-3"><Clock className="w-5 h-5 text-gray-400" /><span className="text-sm font-medium text-gray-600">Response Rate</span></div>
                  <span className="text-sm font-bold text-indigo-600">Very High</span>
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-sm">
              <CardHeader><CardTitle className="text-lg">Eligibility Criteria</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-xl border border-amber-100 bg-amber-50/50">
                  <div className="flex items-center space-x-2 text-amber-700 font-bold text-sm mb-2"><ShieldCheck className="w-4 h-4" /><span>Minimum Qualification</span></div>
                  <p className="text-sm text-amber-800 font-medium">{job.qualifications?.min_qualification || "Bachelor's Degree in relevant field"}</p>
                </div>
                <div className="p-4 rounded-xl border border-indigo-100 bg-indigo-50/50">
                  <div className="flex items-center space-x-2 text-indigo-700 font-bold text-sm mb-2"><Zap className="w-4 h-4" /><span>Preferred Qualification</span></div>
                  <p className="text-sm text-indigo-800 font-medium">{job.qualifications?.preferred_qualification || 'Strong analytical and problem-solving skills'}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {showResumeModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md">
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Choose a Resume</h2>
                <p className="text-sm text-gray-500 mt-0.5">Select which resume to send with your application</p>
              </div>
              <button onClick={() => setShowResumeModal(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              {loadingResumes ? (
                <div className="py-8 text-center text-gray-400 text-sm">Loading resumes...</div>
              ) : resumes.length === 0 ? (
                <div className="py-8 text-center space-y-3">
                  <Upload className="w-10 h-10 text-gray-300 mx-auto" />
                  <p className="text-sm text-gray-500 font-medium">No resumes uploaded yet.</p>
                  <p className="text-xs text-gray-400">Go to your profile → Documents tab to upload a resume first.</p>
                  <Button variant="outline" size="sm" onClick={() => { setShowResumeModal(false); router.push('/dashboard/student/profile'); }}>
                    Go to Profile
                  </Button>
                </div>
              ) : (
                <>
                  {resumes.map(resume => (
                    <label key={resume.id} className={`flex items-center space-x-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${selectedResumeId === resume.id ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20' : 'border-gray-100 dark:border-gray-800 hover:border-indigo-200'}`}>
                      <input type="radio" name="resume" value={resume.id} checked={selectedResumeId === resume.id}
                        onChange={() => setSelectedResumeId(resume.id)} className="accent-indigo-600" />
                      <div className="w-10 h-10 rounded-xl bg-white dark:bg-gray-800 flex items-center justify-center text-red-500 shadow-sm border border-gray-100 dark:border-gray-700 flex-shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-gray-900 dark:text-white text-sm truncate">{resume.name}</p>
                        <p className="text-xs text-gray-400">Uploaded {new Date(resume.uploaded_at).toLocaleDateString()}</p>
                      </div>
                    </label>
                  ))}
                  <div className="pt-2 text-xs text-gray-400 text-center">
                    You can also apply without selecting a resume.
                  </div>
                </>
              )}
            </div>
            {resumes.length > 0 && (
              <div className="p-6 pt-0 flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => { setSelectedResumeId(''); handleApply(); }}>
                  Apply without resume
                </Button>
                <Button className="flex-1 bg-indigo-600 hover:bg-indigo-700 font-bold" loading={applying}
                  disabled={!selectedResumeId} onClick={handleApply}>
                  Apply with selected
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
