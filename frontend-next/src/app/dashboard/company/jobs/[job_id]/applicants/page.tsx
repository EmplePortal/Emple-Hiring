'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardContent, CardFooter } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { interviewService } from '@/services/interviewService';
import { cn } from '@/components/ui/Button';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Users, Search, GraduationCap, Mail, Phone, FileText,
  Calendar, Briefcase, Download, Video, X, AlertCircle,
  PlusCircle, ArrowLeft, CheckCircle
} from 'lucide-react';

interface Applicant {
  id: number;
  student_id: number;
  full_name: string;
  email: string;
  phone?: string;
  college_name: string;
  status: string;
  applied_at: string;
  resume_url?: string;
  current_round?: string;
  assessment_result?: {
    score: number | null;
    percentage: number | null;
    status: string;
  };
  active_assessment_id?: string;
}

interface InterviewRound {
  id: number;
  round_name: string;
  round_type: string;
  duration_minutes: number;
}

export default function JobApplicantsPage() {
  const { job_id } = useParams<{ job_id: string }>();

  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [jobTitle, setJobTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [exporting, setExporting] = useState(false);

  // Schedule Interview Modal
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedApplicant, setSelectedApplicant] = useState<Applicant | null>(null);
  const [interviewRounds, setInterviewRounds] = useState<InterviewRound[]>([]);
  const [schedulingInterview, setSchedulingInterview] = useState(false);
  const [showQuickAddRound, setShowQuickAddRound] = useState(false);
  const [quickRoundForm, setQuickRoundForm] = useState({
    round_name: '', round_type: 'technical', duration_minutes: 60
  });
  const [scheduleForm, setScheduleForm] = useState({
    round_id: '', scheduled_at: '', mode: 'google_meet',
    interviewer_name: '', interviewer_email: '', notes: ''
  });

  // Assessment Modal
  const [showAssessmentModal, setShowAssessmentModal] = useState(false);
  const [assessments, setAssessments] = useState<{ id: string; title: string }[]>([]);
  const [schedulingAssessment, setSchedulingAssessment] = useState(false);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [applicantsRes, jobRes, assessmentsRes] = await Promise.all([
          api.get(`/company/jobs/${job_id}/applications`),
          api.get(`/company/jobs/${job_id}`),
          api.get('/assessment/').catch(() => ({ data: [] })),
        ]);
        setApplicants(applicantsRes.data);
        setJobTitle(jobRes.data.title || `Job #${job_id}`);
        setAssessments(assessmentsRes.data);
      } catch (err) {
        console.error('Failed to fetch data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [job_id]);

  const handleUpdateStatus = async (id: number, status: string) => {
    try {
      await api.post(`/company/applications/${id}/status`, { status });
      setApplicants(prev => prev.map(a => a.id === id ? { ...a, status } : a));
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const response = await api.get(`/company/jobs/${job_id}/export-applicants`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `applicants_${jobTitle.replace(/\s+/g, '_')}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert('Failed to export applicants.');
    } finally {
      setExporting(false);
    }
  };

  const handleScheduleInterview = async (applicant: Applicant) => {
    setSelectedApplicant(applicant);
    setShowScheduleModal(true);
    setShowQuickAddRound(false);
    try {
      const rounds = await interviewService.getRoundsByJob(parseInt(job_id));
      setInterviewRounds(rounds);
    } catch (err) {
      console.error('Failed to fetch rounds:', err);
    }
  };

  const handleQuickAddRound = async () => {
    if (!quickRoundForm.round_name) return;
    setSchedulingInterview(true);
    try {
      const newRound = await interviewService.createRound({
        job_id: parseInt(job_id),
        round_name: quickRoundForm.round_name,
        round_type: quickRoundForm.round_type as any,
        round_order: interviewRounds.length + 1,
        duration_minutes: quickRoundForm.duration_minutes,
        description: `Created during interview scheduling for ${selectedApplicant?.full_name}`
      });
      setInterviewRounds(prev => [...prev, newRound]);
      setScheduleForm(f => ({ ...f, round_id: newRound.id.toString() }));
      setShowQuickAddRound(false);
      setQuickRoundForm({ round_name: '', round_type: 'technical', duration_minutes: 60 });
      alert('New interview round created!');
    } catch (err) {
      alert('Failed to create new round. Please try again.');
    } finally {
      setSchedulingInterview(false);
    }
  };

  const handleSubmitSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApplicant) return;
    setSchedulingInterview(true);
    try {
      await interviewService.scheduleInterview({
        application_id: selectedApplicant.id,
        round_id: parseInt(scheduleForm.round_id),
        scheduled_at: new Date(scheduleForm.scheduled_at).toISOString(),
        duration_minutes: 60,
        mode: scheduleForm.mode as any,
        notes: scheduleForm.notes,
        interviewers: [{
          interviewer_user_id: 0,
          interviewer_name: scheduleForm.interviewer_name,
          interviewer_email: scheduleForm.interviewer_email,
          is_primary: true
        }]
      });
      alert('Interview scheduled successfully!');
      setShowScheduleModal(false);
      setScheduleForm({ round_id: '', scheduled_at: '', mode: 'google_meet', interviewer_name: '', interviewer_email: '', notes: '' });
    } catch (err) {
      alert('Failed to schedule interview. Please try again.');
    } finally {
      setSchedulingInterview(false);
    }
  };

  const handleScheduleAssessment = async () => {
    if (!selectedApplicant || !selectedAssessmentId) return;
    setSchedulingAssessment(true);
    try {
      await api.post(`/company/applications/${selectedApplicant.id}/assign-assessment/`, { assessment_id: selectedAssessmentId });
      setShowAssessmentModal(false);
      const res = await api.get(`/company/jobs/${job_id}/applications`);
      setApplicants(res.data);
      alert('Assessment assigned successfully!');
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to assign assessment. Please try again.');
    } finally {
      setSchedulingAssessment(false);
    }
  };

  const filtered = applicants.filter(a => {
    const matchSearch = a.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = filterStatus === 'all' || a.status === filterStatus;
    return matchSearch && matchStatus;
  });

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-8">
          <div className="h-12 bg-gray-200 dark:bg-gray-800 rounded-xl max-w-2xl" />
          <div className="h-96 bg-gray-200 dark:bg-gray-800 rounded-xl" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/dashboard/company/jobs">
              <Button variant="ghost" size="sm" className="rounded-xl">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Jobs
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">{jobTitle} — Applicants</h1>
              <p className="text-gray-500 dark:text-gray-400">{applicants.length} total applicants for this role.</p>
            </div>
          </div>
          <Button
            onClick={handleExport}
            loading={exporting}
            className="h-11 px-6 rounded-xl shadow-lg bg-indigo-600 hover:bg-indigo-700 transition-all"
          >
            <Download className="w-5 h-5 mr-2" />
            Export to Excel
          </Button>
        </div>

        {/* Search + Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex-1 max-w-2xl relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-indigo-600 transition-colors" />
            <input
              type="text"
              placeholder="Search by name or email..."
              className="w-full pl-12 h-14 text-lg rounded-2xl border-none shadow-sm focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/20 transition-all bg-white dark:bg-gray-900 dark:text-white"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center space-x-3 overflow-x-auto pb-2 lg:pb-0">
            {['all', 'applied', 'shortlisted', 'offered', 'assessment_pending', 'assessment_completed'].map(s => (
              <Button key={s} variant={filterStatus === s ? 'primary' : 'outline'} size="sm"
                onClick={() => setFilterStatus(s)} className="rounded-full whitespace-nowrap capitalize">
                {s === 'all' ? 'All' : s.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}
              </Button>
            ))}
          </div>
        </div>

        {/* Applicants Grid */}
        <div className="space-y-6">
          {filtered.length === 0 ? (
            <div className="py-20 text-center space-y-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
              <div className="w-20 h-20 bg-gray-50 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto text-gray-300">
                <Users className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">No matching applicants found</h3>
              <p className="text-gray-500 max-w-sm mx-auto">Try adjusting your search or filters.</p>
              <Button variant="outline" onClick={() => { setSearchQuery(''); setFilterStatus('all'); }}>
                Clear all filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {filtered.map(applicant => (
                <Card key={applicant.id} className="group hover:border-indigo-600 transition-all duration-300 overflow-hidden shadow-sm border-gray-100 dark:border-gray-800">
                  <CardHeader className="bg-gray-50/50 dark:bg-gray-800/50 flex flex-row items-center justify-between py-4">
                    <div className="flex items-center space-x-2">
                      <Badge variant={
                        applicant.status === 'applied' ? 'default' :
                        applicant.status === 'shortlisted' ? 'warning' :
                        applicant.status === 'offered' ? 'success' : 'outline'
                      }>
                        {applicant.status.charAt(0).toUpperCase() + applicant.status.slice(1).replace('_', ' ')}
                      </Badge>
                      {applicant.current_round && (
                        <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 border-none">
                          Round: {applicant.current_round}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 flex items-center font-medium">
                      <Calendar className="w-3 h-3 mr-1" />
                      Applied {new Date(applicant.applied_at).toLocaleDateString()}
                    </p>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-14 h-14 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 font-bold text-lg uppercase shadow-inner">
                          {applicant.full_name.charAt(0)}
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-lg font-bold text-gray-900 dark:text-white leading-tight">{applicant.full_name}</h3>
                          <div className="flex flex-wrap gap-2 items-center">
                            <p className="text-xs text-gray-500 flex items-center font-medium">
                              <GraduationCap className="w-4 h-4 mr-1.5 text-indigo-600" />
                              {applicant.college_name}
                            </p>
                            {applicant.current_round && (
                              <Badge variant="secondary" className="bg-indigo-100 text-indigo-700 border-none text-[10px] h-5">
                                Current Round: {applicant.current_round}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-gray-100 dark:border-gray-800 pt-6">
                      <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <span className="truncate">{applicant.email}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
                        <Phone className="w-4 h-4 text-gray-400" />
                        <span>{applicant.phone || '+91 9876543210'}</span>
                      </div>
                    </div>
                    {applicant.assessment_result && (
                      <div className="mt-4 p-4 rounded-xl bg-indigo-50/50 border border-indigo-100/50 space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-black text-indigo-600 uppercase tracking-widest">Assessment Result</p>
                          <Badge className={cn(
                            "text-[10px] px-2 py-0.5",
                            applicant.assessment_result.status === 'completed' ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                          )}>
                            {applicant.assessment_result.status.replace('_', ' ').toUpperCase()}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-bold text-gray-700 dark:text-gray-300">Score:</p>
                          <p className="text-lg font-black text-indigo-700">
                            {applicant.assessment_result.score !== null
                              ? `${applicant.assessment_result.score} (${applicant.assessment_result.percentage}%)`
                              : 'Pending'}
                          </p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                  <CardFooter className="bg-gray-50/30 dark:bg-gray-800/30 flex items-center justify-between py-4">
                    <div className="flex items-center space-x-2">
                      <Button variant="ghost" size="sm" className="text-indigo-600 hover:bg-indigo-50 font-bold rounded-lg"
                        onClick={() => window.open(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'}${applicant.resume_url}`, '_blank')}>
                        <FileText className="w-4 h-4 mr-2" />
                        Resume
                      </Button>
                    </div>
                    <div className="flex items-center space-x-2">
                      {['applied', 'shortlisted', 'assessment_pending', 'assessment_completed'].includes(applicant.status) && (
                        <Button size="sm" variant="outline"
                          className="text-indigo-600 border-indigo-200 hover:bg-indigo-50 font-bold rounded-lg"
                          onClick={() => { setSelectedApplicant(applicant); setShowAssessmentModal(true); }}>
                          <PlusCircle className="w-4 h-4 mr-2" />
                          {applicant.assessment_result ? 'Next Test' : 'Assign Test'}
                        </Button>
                      )}
                      {['applied', 'shortlisted', 'assessment_pending', 'assessment_completed'].includes(applicant.status) && (
                        <Button size="sm" className="bg-blue-600 hover:bg-blue-700 font-bold rounded-lg"
                          onClick={() => handleScheduleInterview(applicant)}>
                          <Video className="w-4 h-4 mr-2" />
                          Schedule
                        </Button>
                      )}
                      {applicant.status === 'applied' && (
                        <Button size="sm" className="bg-amber-600 hover:bg-amber-700 font-bold rounded-lg"
                          onClick={() => handleUpdateStatus(applicant.id, 'shortlisted')}>
                          Shortlist
                        </Button>
                      )}
                      {['shortlisted', 'assessment_pending', 'assessment_completed'].includes(applicant.status) && (
                        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 font-bold rounded-lg"
                          onClick={() => handleUpdateStatus(applicant.id, 'offered')}>
                          Offer
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50 font-bold rounded-lg"
                        onClick={() => handleUpdateStatus(applicant.id, 'rejected')}>
                        Reject
                      </Button>
                    </div>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Schedule Interview Modal */}
      {showScheduleModal && selectedApplicant && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between sticky top-0 bg-white dark:bg-gray-900">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Schedule Interview</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {selectedApplicant.full_name} — {jobTitle}
                </p>
              </div>
              <button onClick={() => setShowScheduleModal(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <form onSubmit={handleSubmitSchedule} className="space-y-6">
                {/* Interview Round */}
                <div className="bg-gray-50 dark:bg-gray-800/50 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">Interview Round</label>
                    {!showQuickAddRound && (
                      <button type="button" onClick={() => setShowQuickAddRound(true)}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center">
                        <PlusCircle className="w-3 h-3 mr-1" />
                        Create New Round
                      </button>
                    )}
                  </div>
                  {!showQuickAddRound ? (
                    <div className="space-y-3">
                      <select required value={scheduleForm.round_id}
                        onChange={e => setScheduleForm({ ...scheduleForm, round_id: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 shadow-sm transition-all">
                        <option value="">Select a round</option>
                        {interviewRounds.map(round => (
                          <option key={round.id} value={round.id}>
                            {round.round_name} ({round.duration_minutes} mins)
                          </option>
                        ))}
                      </select>
                      {interviewRounds.length === 0 && (
                        <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                          <p className="text-sm text-amber-700 dark:text-amber-400 mb-2 flex items-center">
                            <AlertCircle className="w-4 h-4 mr-2" />
                            No interview rounds found for this job.
                          </p>
                          <Button type="button" size="sm" variant="outline"
                            className="w-full text-indigo-600 border-indigo-200 hover:bg-indigo-50 font-bold"
                            onClick={() => setShowQuickAddRound(true)}>
                            Create First Round Now
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4 p-4 bg-white dark:bg-gray-900 rounded-xl border border-indigo-100 dark:border-indigo-900/30 shadow-sm animate-in fade-in slide-in-from-top-2">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-bold text-indigo-600">Quick Create Round</h4>
                        <button type="button" onClick={() => setShowQuickAddRound(false)}
                          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">
                          <X className="w-4 h-4 text-gray-400" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-gray-500 mb-1">Round Name</label>
                          <input type="text" placeholder="e.g. Technical Round 1"
                            className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                            value={quickRoundForm.round_name}
                            onChange={e => setQuickRoundForm({ ...quickRoundForm, round_name: e.target.value })} />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-500 mb-1">Type</label>
                          <select className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                            value={quickRoundForm.round_type}
                            onChange={e => setQuickRoundForm({ ...quickRoundForm, round_type: e.target.value })}>
                            <option value="technical">Technical</option>
                            <option value="managerial">Managerial</option>
                            <option value="hr">HR</option>
                            <option value="behavioral">Behavioral</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-500 mb-1">Duration (mins)</label>
                          <input type="number" step="15" min="15"
                            className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                            value={quickRoundForm.duration_minutes}
                            onChange={e => setQuickRoundForm({ ...quickRoundForm, duration_minutes: parseInt(e.target.value) })} />
                        </div>
                      </div>
                      <div className="flex items-center justify-end space-x-2 pt-2">
                        <Button type="button" variant="ghost" size="sm" onClick={() => setShowQuickAddRound(false)}>Cancel</Button>
                        <Button type="button" size="sm" className="bg-indigo-600 text-white font-bold px-4"
                          onClick={handleQuickAddRound} loading={schedulingInterview} disabled={!quickRoundForm.round_name}>
                          Add & Select
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Date & Time</label>
                    <input type="datetime-local" required value={scheduleForm.scheduled_at}
                      onChange={e => setScheduleForm({ ...scheduleForm, scheduled_at: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 shadow-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Interview Mode</label>
                    <select required value={scheduleForm.mode}
                      onChange={e => setScheduleForm({ ...scheduleForm, mode: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 shadow-sm">
                      <option value="google_meet">Google Meet</option>
                      <option value="zoom">Zoom</option>
                      <option value="built_in">Built-in Video</option>
                      <option value="in_person">In Person</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Interviewer Name</label>
                    <input type="text" required value={scheduleForm.interviewer_name}
                      onChange={e => setScheduleForm({ ...scheduleForm, interviewer_name: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                      placeholder="John Doe" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Interviewer Email</label>
                    <input type="email" required value={scheduleForm.interviewer_email}
                      onChange={e => setScheduleForm({ ...scheduleForm, interviewer_email: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                      placeholder="john@company.com" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Notes (Optional)</label>
                  <textarea value={scheduleForm.notes}
                    onChange={e => setScheduleForm({ ...scheduleForm, notes: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                    placeholder="Any additional notes for the interview..." />
                </div>

                <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-800">
                  <Button type="button" variant="outline" onClick={() => setShowScheduleModal(false)} disabled={schedulingInterview}>
                    Cancel
                  </Button>
                  <Button type="submit" loading={schedulingInterview} disabled={interviewRounds.length === 0}
                    className="bg-indigo-600 hover:bg-indigo-700">
                    <Video className="w-4 h-4 mr-2" />
                    Schedule Interview
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Assign Assessment Modal */}
      {showAssessmentModal && selectedApplicant && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="p-6 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Schedule Assessment</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Assign a test to {selectedApplicant.full_name}
                </p>
              </div>
              <button onClick={() => setShowAssessmentModal(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Select Assessment</label>
                <select
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 shadow-sm"
                  value={selectedAssessmentId}
                  onChange={e => setSelectedAssessmentId(e.target.value)}>
                  <option value="">Choose an assessment...</option>
                  {assessments.map(a => (
                    <option key={a.id} value={a.id}>{a.title}</option>
                  ))}
                </select>
                <p className="text-xs text-gray-400">The student will be notified and can attempt the test immediately.</p>
              </div>
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-800">
                <Button type="button" variant="outline" onClick={() => setShowAssessmentModal(false)} disabled={schedulingAssessment}>
                  Cancel
                </Button>
                <Button onClick={handleScheduleAssessment} loading={schedulingAssessment} disabled={!selectedAssessmentId}
                  className="bg-indigo-600 hover:bg-indigo-700">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Assign Assessment
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
