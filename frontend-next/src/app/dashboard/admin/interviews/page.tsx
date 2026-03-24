'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { 
  Calendar, Search, Clock, Video, CheckCircle, AlertCircle,
  Building2, Users, GraduationCap, BarChart3, X, MapPin, FileText
} from 'lucide-react';

interface Interview {
  id: number;
  application_id: number;
  round_id: number;
  scheduled_at: string;
  duration_minutes: number;
  mode: string;
  status: string;
  meeting_link?: string;
  location?: string;
  notes?: string;
  job_title?: string;
  round_name?: string;
  student_name?: string;
  student_email?: string;
  application?: {
    student?: { user: { full_name: string }; college?: { name: string } };
    job?: { title: string; company: { name: string } };
  };
}

export default function AdminInterviewsPage() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [disabling, setDisabling] = useState(false);

  useEffect(() => { fetchInterviews(); }, []);

  const fetchInterviews = async () => {
    try {
      const response = await api.get('/interviews/');
      setInterviews(response.data);
    } catch (error) {
      console.error('Failed to fetch interviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = async (interview: Interview) => {
    setDetailLoading(true);
    setSelectedInterview(interview);
    try {
      const res = await api.get(`/interviews/${interview.id}`);
      setSelectedInterview(res.data);
    } catch (err) {
      console.error('Failed to fetch interview details:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDisable = async (id: number) => {
    if (!confirm('Are you sure you want to disable (cancel) this interview?')) return;
    setDisabling(true);
    try {
      const res = await api.patch(`/interviews/${id}/disable`);
      setInterviews(prev => prev.map(i => i.id === id ? { ...i, status: 'cancelled' } : i));
      if (selectedInterview?.id === id) setSelectedInterview({ ...selectedInterview, status: 'cancelled' });
    } catch (err) {
      alert('Failed to disable interview.');
    } finally {
      setDisabling(false);
    }
  };

  const filteredInterviews = interviews.filter(interview => {
    const studentName = interview.student_name || interview.application?.student?.user?.full_name || '';
    const companyName = interview.application?.job?.company?.name || '';
    const jobTitle = interview.job_title || interview.application?.job?.title || '';
    const matchesSearch =
      studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      jobTitle.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || interview.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: interviews.length,
    scheduled: interviews.filter(i => i.status === 'scheduled').length,
    completed: interviews.filter(i => i.status === 'completed').length,
    cancelled: interviews.filter(i => i.status === 'cancelled' || i.status === 'no_show').length,
  };

  const getStatusConfig = (status: string) => {
    const config: Record<string, { variant: 'success' | 'warning' | 'error' | 'default', icon: any }> = {
      scheduled: { variant: 'default', icon: Clock },
      in_progress: { variant: 'warning', icon: Video },
      completed: { variant: 'success', icon: CheckCircle },
      cancelled: { variant: 'error', icon: AlertCircle },
      no_show: { variant: 'error', icon: AlertCircle },
    };
    return config[status] || config.scheduled;
  };

  const getModeLabel = (mode: string) => ({
    google_meet: 'Google Meet', zoom: 'Zoom', built_in: 'Built-in', in_person: 'In Person',
  }[mode] || mode);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-8">
          <div className="h-12 bg-gray-200 dark:bg-gray-800 rounded-xl max-w-2xl" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1,2,3,4].map(i => <div key={i} className="h-32 bg-gray-200 dark:bg-gray-800 rounded-xl" />)}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Interview Management</h1>
          <p className="text-gray-500 dark:text-gray-400">Monitor all interviews across the platform</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Total Interviews', value: stats.total, icon: BarChart3, color: 'indigo' },
            { label: 'Scheduled', value: stats.scheduled, icon: Calendar, color: 'blue' },
            { label: 'Completed', value: stats.completed, icon: CheckCircle, color: 'green' },
            { label: 'Cancelled', value: stats.cancelled, icon: AlertCircle, color: 'red' },
          ].map(({ label, value, icon: Icon, color }) => (
            <Card key={label} className="p-6 border-none shadow-sm dark:bg-gray-900">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{label}</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">{value}</p>
                </div>
                <div className={`bg-${color}-50 dark:bg-${color}-900/30 p-3 rounded-xl`}>
                  <Icon className={`w-6 h-6 text-${color}-600 dark:text-${color}-400`} />
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Search + Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex-1 max-w-2xl relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-indigo-600 transition-colors" />
            <input type="text" placeholder="Search by student, company, or job..."
              className="w-full pl-12 h-14 text-lg rounded-2xl border-none shadow-sm focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/20 transition-all bg-white dark:bg-gray-900 dark:text-white"
              value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          </div>
          <div className="flex items-center space-x-3">
            {['all', 'scheduled', 'completed', 'cancelled'].map(s => (
              <Button key={s} variant={filterStatus === s ? 'primary' : 'outline'} size="sm"
                onClick={() => setFilterStatus(s)} className="rounded-full capitalize">
                {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
              </Button>
            ))}
          </div>
        </div>

        {/* Interviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredInterviews.length > 0 ? filteredInterviews.map(interview => {
            const statusConfig = getStatusConfig(interview.status);
            const StatusIcon = statusConfig.icon;
            const studentName = interview.student_name || interview.application?.student?.user?.full_name;
            const companyName = interview.application?.job?.company?.name;
            const jobTitle = interview.job_title || interview.application?.job?.title;
            const collegeName = interview.application?.student?.college?.name;
            const isDisabled = interview.status === 'cancelled' || interview.status === 'no_show';

            return (
              <Card key={interview.id} className="hover:shadow-lg transition-all border-none shadow-sm dark:bg-gray-900 overflow-hidden flex flex-col">
                <div className="p-6 flex-1">
                  <div className="flex items-start justify-between mb-4">
                    <div className="bg-indigo-50 dark:bg-indigo-900/30 p-3 rounded-xl">
                      <Video className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <Badge variant={statusConfig.variant} className="flex items-center gap-1">
                      <StatusIcon className="w-3 h-3" />
                      {interview.status}
                    </Badge>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 line-clamp-1">
                    {jobTitle || `Interview #${interview.id}`}
                  </h3>
                  <div className="space-y-3 mb-6">
                    {studentName && (
                      <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                        <Users className="w-4 h-4 mr-2 text-gray-400" />
                        <span className="line-clamp-1">{studentName}</span>
                      </div>
                    )}
                    {companyName && (
                      <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                        <Building2 className="w-4 h-4 mr-2 text-gray-400" />
                        <span className="line-clamp-1">{companyName}</span>
                      </div>
                    )}
                    {collegeName && (
                      <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                        <GraduationCap className="w-4 h-4 mr-2 text-gray-400" />
                        <span className="line-clamp-1">{collegeName}</span>
                      </div>
                    )}
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                      <span>{new Date(interview.scheduled_at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Clock className="w-4 h-4 mr-2 text-gray-400" />
                      <span>{new Date(interview.scheduled_at).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })} ({interview.duration_minutes} mins)</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Video className="w-4 h-4 mr-2 text-gray-400" />
                      <span>{getModeLabel(interview.mode)}</span>
                    </div>
                  </div>
                </div>
                <div className="p-4 bg-gray-50/50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800 flex items-center gap-2">
                  <Button variant="ghost" size="sm" className="flex-1 text-indigo-600 dark:text-indigo-400 font-semibold"
                    onClick={() => handleViewDetails(interview)}>
                    View Details
                  </Button>
                  {!isDisabled && (
                    <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50 font-semibold"
                      onClick={() => handleDisable(interview.id)} loading={disabling}>
                      Disable
                    </Button>
                  )}
                </div>
              </Card>
            );
          }) : (
            <div className="col-span-full py-20 text-center">
              <div className="bg-gray-100 dark:bg-gray-800 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No interviews found</h3>
              <p className="text-gray-500 max-w-sm mx-auto">
                {filterStatus !== 'all' ? `No ${filterStatus} interviews at the moment.` : 'Interviews will appear here once companies start scheduling them.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* View Details Modal */}
      {selectedInterview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between sticky top-0 bg-white dark:bg-gray-900">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Interview Details</h2>
                <p className="text-sm text-gray-500 mt-0.5">#{selectedInterview.id}</p>
              </div>
              <button onClick={() => setSelectedInterview(null)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailLoading ? (
              <div className="p-6 space-y-4 animate-pulse">
                {[1,2,3,4,5].map(i => <div key={i} className="h-8 bg-gray-200 dark:bg-gray-800 rounded-lg" />)}
              </div>
            ) : (
              <div className="p-6 space-y-5">
                {/* Status */}
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Status</span>
                  <Badge variant={getStatusConfig(selectedInterview.status).variant} className="flex items-center gap-1 capitalize">
                    {selectedInterview.status}
                  </Badge>
                </div>

                {/* Job & Round */}
                <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <Building2 className="w-4 h-4 text-indigo-500 shrink-0" />
                    <div>
                      <p className="text-xs text-gray-400">Job Title</p>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">{selectedInterview.job_title || '—'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FileText className="w-4 h-4 text-indigo-500 shrink-0" />
                    <div>
                      <p className="text-xs text-gray-400">Round</p>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">{selectedInterview.round_name || '—'}</p>
                    </div>
                  </div>
                </div>

                {/* Student */}
                <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <Users className="w-4 h-4 text-indigo-500 shrink-0" />
                    <div>
                      <p className="text-xs text-gray-400">Student</p>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">{selectedInterview.student_name || '—'}</p>
                    </div>
                  </div>
                  {selectedInterview.student_email && (
                    <div className="flex items-center gap-3">
                      <span className="w-4 h-4 shrink-0" />
                      <p className="text-sm text-gray-500 dark:text-gray-400">{selectedInterview.student_email}</p>
                    </div>
                  )}
                </div>

                {/* Schedule */}
                <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <Calendar className="w-4 h-4 text-indigo-500 shrink-0" />
                    <div>
                      <p className="text-xs text-gray-400">Scheduled At</p>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">
                        {new Date(selectedInterview.scheduled_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="w-4 h-4 text-indigo-500 shrink-0" />
                    <div>
                      <p className="text-xs text-gray-400">Duration</p>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">{selectedInterview.duration_minutes} minutes</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Video className="w-4 h-4 text-indigo-500 shrink-0" />
                    <div>
                      <p className="text-xs text-gray-400">Mode</p>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">{getModeLabel(selectedInterview.mode)}</p>
                    </div>
                  </div>
                  {selectedInterview.meeting_link && (
                    <div className="flex items-center gap-3">
                      <span className="w-4 h-4 shrink-0" />
                      <a href={selectedInterview.meeting_link} target="_blank" rel="noreferrer"
                        className="text-sm text-indigo-600 underline truncate">{selectedInterview.meeting_link}</a>
                    </div>
                  )}
                  {selectedInterview.location && (
                    <div className="flex items-center gap-3">
                      <MapPin className="w-4 h-4 text-indigo-500 shrink-0" />
                      <p className="text-sm text-gray-700 dark:text-gray-300">{selectedInterview.location}</p>
                    </div>
                  )}
                </div>

                {/* Notes */}
                {selectedInterview.notes && (
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4">
                    <p className="text-xs text-gray-400 mb-1">Notes</p>
                    <p className="text-sm text-gray-700 dark:text-gray-300">{selectedInterview.notes}</p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-200 dark:border-gray-800">
                  <Button variant="outline" onClick={() => setSelectedInterview(null)}>Close</Button>
                  {selectedInterview.status !== 'cancelled' && selectedInterview.status !== 'no_show' && (
                    <Button className="bg-red-600 hover:bg-red-700" loading={disabling}
                      onClick={() => handleDisable(selectedInterview.id)}>
                      Disable Interview
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
