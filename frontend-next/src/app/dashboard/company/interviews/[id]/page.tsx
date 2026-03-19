'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { interviewService } from '@/services/interviewService';
import { Interview, InterviewEvaluation } from '@/types/interview';
import { 
  ArrowLeft, 
  Calendar, 
  Clock, 
  Video, 
  User, 
  Briefcase, 
  FileText, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Loader2,
  ExternalLink,
  Users,
  MessageSquare
} from 'lucide-react';

export default function InterviewDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const interviewId = parseInt(params.id as string);
  
  const [interview, setInterview] = useState<Interview | null>(null);
  const [evaluations, setEvaluations] = useState<InterviewEvaluation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        const [interviewData, evaluationData] = await Promise.all([
          interviewService.getInterview(interviewId),
          interviewService.getEvaluations(interviewId)
        ]);
        setInterview(interviewData);
        setEvaluations(evaluationData);
      } catch (err) {
        console.error('Failed to fetch interview details:', err);
      } finally {
        setLoading(false);
      }
    };
    if (interviewId) fetchDetails();
  }, [interviewId]);

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'success' | 'warning' | 'error' | 'default'> = {
      scheduled: 'default',
      in_progress: 'warning',
      completed: 'success',
      cancelled: 'error',
      no_show: 'error',
      rescheduled: 'warning',
    };
    return <Badge variant={variants[status] || 'default'}>{status.replace('_', ' ').toUpperCase()}</Badge>;
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!interview) {
    return (
      <DashboardLayout>
        <div className="text-center py-20">
          <h2 className="text-2xl font-bold text-gray-900">Interview not found</h2>
          <Button onClick={() => router.back()} className="mt-4">Go Back</Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-8 pb-20">
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => router.back()} className="group">
            <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
            Back to Interviews
          </Button>
          <div className="flex items-center gap-3">
            {getStatusBadge(interview.status)}
            {interview.status === 'scheduled' && (
               <Button variant="primary" onClick={() => window.open(interview.meeting_link, '_blank')}>
                 Join Meeting <ExternalLink className="ml-2 w-4 h-4" />
               </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Card className="border-none shadow-sm overflow-hidden">
              <div className="h-2 bg-indigo-600 w-full" />
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl font-black text-gray-900">Interview Session</CardTitle>
                    <CardDescription>Details of the scheduled conversation.</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6 pt-4">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Scheduled Date</p>
                    <div className="flex items-center text-gray-900 font-bold">
                      <Calendar className="w-4 h-4 mr-2 text-indigo-500" />
                      {new Date(interview.scheduled_at).toLocaleDateString('en-IN', { 
                        timeZone: 'Asia/Kolkata',
                        dateStyle: 'full' 
                      })}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Scheduled Time</p>
                    <div className="flex items-center text-gray-900 font-bold">
                      <Clock className="w-4 h-4 mr-2 text-indigo-500" />
                      {new Date(interview.scheduled_at).toLocaleTimeString('en-IN', { 
                        timeZone: 'Asia/Kolkata',
                        timeStyle: 'short' 
                      })}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Meeting Link / Location</p>
                  <div className="flex items-center text-indigo-600 font-bold break-all">
                    <Video className="w-4 h-4 mr-2 text-indigo-500" />
                    {interview.meeting_link || interview.location || 'Not provided'}
                  </div>
                </div>

                {interview.notes && (
                  <div className="space-y-1 p-4 bg-gray-50 rounded-xl border border-gray-100">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Internal Notes</p>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{interview.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardHeader className="border-b border-gray-50">
                <CardTitle className="flex items-center text-xl">
                  <MessageSquare className="w-5 h-5 mr-2 text-indigo-600" />
                  Evaluations & Feedback
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {evaluations && evaluations.length > 0 ? (
                  <div className="divide-y divide-gray-50">
                    {evaluations.map((evaluation) => (
                      <div key={evaluation.id} className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-xs">
                              {evaluation.interviewer_name?.charAt(0) || 'U'}
                            </div>
                            <p className="font-bold text-gray-900">{evaluation.interviewer_name || 'Unknown Interviewer'}</p>
                          </div>
                          <Badge variant={evaluation.decision === 'selected' ? 'success' : 'error'}>
                            {evaluation.decision.toUpperCase()}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                           <div className="bg-gray-50 p-3 rounded-lg">
                             <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Rating</p>
                             <p className="text-lg font-black text-indigo-600">{evaluation.overall_rating}/5</p>
                           </div>
                        </div>
                        <div className="space-y-1">
                           <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Comments</p>
                           <p className="text-sm text-gray-600 leading-relaxed">{evaluation.comments}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center">
                    <p className="text-gray-500 italic">No evaluations submitted yet.</p>
                    {interview.status === 'completed' && (
                      <Button 
                        variant="outline" 
                        className="mt-4"
                        onClick={() => router.push(`/dashboard/company/interviews/${interviewId}/evaluate`)}
                      >
                        Submit Evaluation
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-8">
            <Card className="border-none shadow-sm overflow-hidden">
              <CardHeader className="bg-gray-50/50 border-b border-gray-100">
                <CardTitle className="text-lg flex items-center">
                  <User className="w-4 h-4 mr-2 text-indigo-600" />
                  Candidate Info
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-xl font-black">
                    {interview.application?.student?.user?.full_name?.charAt(0) || '?'}
                  </div>
                  <div>
                    <p className="font-black text-gray-900 tracking-tight leading-none mb-1">
                      {interview.application?.student?.user?.full_name || 'Unknown Candidate'}
                    </p>
                    <p className="text-xs text-gray-500 font-medium">{interview.application?.student?.user?.email || 'N/A'}</p>
                  </div>
                </div>
                <div className="space-y-3 pt-2 border-t border-gray-50">
                   <div className="flex items-center text-sm">
                     <Briefcase className="w-4 h-4 mr-2 text-gray-400" />
                     <span className="text-gray-600 font-medium line-clamp-1">{interview.application?.job?.title || 'N/A'}</span>
                   </div>
                   <div className="flex items-center text-sm">
                     <FileText className="w-4 h-4 mr-2 text-gray-400" />
                     <span className="text-gray-600 font-medium">{interview.round?.round_name || 'N/A'}</span>
                   </div>
                </div>
                <Button 
                  variant="secondary" 
                  className="w-full mt-2"
                  disabled={!interview.application?.student?.user?.full_name}
                  onClick={() => router.push(`/dashboard/company/applicants?search=${interview.application?.student?.user?.full_name}`)}
                >
                  View Profile
                </Button>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm overflow-hidden">
               <CardHeader className="bg-gray-50/50 border-b border-gray-100">
                 <CardTitle className="text-lg flex items-center">
                   <Users className="w-4 h-4 mr-2 text-indigo-600" />
                   Interviewers
                 </CardTitle>
               </CardHeader>
               <CardContent className="pt-6 space-y-4">
                 {interview.assignments && interview.assignments.length > 0 ? (
                   interview.assignments.map((assignment) => (
                     <div key={assignment.id} className="flex items-center justify-between group">
                       <div className="flex items-center gap-2">
                         <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 font-bold text-xs">
                           {assignment.interviewer_name?.charAt(0) || 'I'}
                         </div>
                         <div>
                           <p className="text-sm font-bold text-gray-900 leading-none mb-0.5">{assignment.interviewer_name || 'Interviewer'}</p>
                           <p className="text-[10px] text-gray-500 uppercase tracking-tighter">{assignment.interviewer_designation || 'Staff'}</p>
                         </div>
                       </div>
                       {assignment.is_primary && (
                         <Badge variant="outline" className="text-[10px] py-0 h-4 border-indigo-100 text-indigo-600">Primary</Badge>
                       )}
                     </div>
                   ))
                 ) : (
                   <p className="text-sm text-gray-500 italic">No interviewers assigned.</p>
                 )}
               </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
