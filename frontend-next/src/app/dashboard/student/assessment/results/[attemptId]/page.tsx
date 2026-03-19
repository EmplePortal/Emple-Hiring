'use client';

import React, { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/services/api';
import { 
  CheckCircle2, 
  XCircle, 
  BarChart3, 
  Award, 
  ArrowLeft,
  Loader2,
  Trophy,
  AlertCircle,
  Target,
  Clock
} from 'lucide-react';

interface SectionResult {
  section_name: string;
  score: number;
  max_score: number;
  percentage: number;
  passed: boolean;
}

interface AssessmentResult {
  attempt_id: string;
  total_correct: number;
  total_wrong: number;
  total_attempted: number;
  total_questions: number;
  final_percentage: number;
  section_results: SectionResult[];
  section_wise_score: Record<string, any>;
  is_reviewed: boolean;
}

export default function AssessmentResultPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const resolvedParams = use(params);
  const attemptId = resolvedParams.attemptId;
  const router = useRouter();
  const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const reason = searchParams?.get('reason');
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResult = async () => {
      try {
        const response = await api.get(`/assessment/attempts/${attemptId}/evaluate`);
        setResult(response.data);
      } catch (err) {
        console.error('Failed to fetch results:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchResult();
  }, [attemptId]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
          <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
          <p className="text-gray-500 font-medium">Calculating your scores...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (!result) {
    return (
      <DashboardLayout>
        <div className="text-center py-20 space-y-4">
          <XCircle className="w-16 h-16 text-red-500 mx-auto" />
          <h2 className="text-2xl font-bold">Failed to load results</h2>
          <Button onClick={() => router.push('/dashboard/student/applications')}>Back to Applications</Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => router.push('/dashboard/student/applications')} className="group">
            <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
            Back to Applications
          </Button>
          <div className="text-sm text-gray-400">Attempt ID: {attemptId.slice(0, 8)}</div>
        </div>

        {/* Hero Score Card */}
        <Card className={`border-none text-white shadow-xl overflow-hidden relative ${
          reason === 'malpractice_limit_exceeded' ? 'bg-gradient-to-br from-rose-600 to-red-700' : 'bg-gradient-to-br from-indigo-600 to-violet-700'
        }`}>
          <div className="absolute top-0 right-0 p-8 opacity-10">
            {reason === 'malpractice_limit_exceeded' ? <AlertCircle className="w-40 h-40" /> : <Trophy className="w-40 h-40" />}
          </div>
          <CardContent className="pt-12 pb-12 text-center relative z-10">
            {reason === 'malpractice_limit_exceeded' ? (
              <XCircle className="w-16 h-16 mx-auto mb-4 text-rose-200" />
            ) : (
              <Award className="w-16 h-16 mx-auto mb-4 text-indigo-200" />
            )}
            
            <h1 className="text-4xl font-black mb-2 tracking-tight">
              {reason === 'malpractice_limit_exceeded' ? 'Test Terminated' : 'Assessment Completed!'}
            </h1>
            <p className="text-indigo-100 text-lg mb-8 opacity-90">
              {reason === 'malpractice_limit_exceeded' 
                ? 'Your test was automatically submitted due to multiple integrity violations.' 
                : 'Great job on finishing your test. Here\'s how you performed.'}
            </p>
            
            <div className="flex justify-center items-baseline space-x-2">
              <span className="text-7xl font-black">{result.is_reviewed ? `${result.final_percentage}%` : '0%'}</span>
              <span className="text-2xl font-bold text-indigo-200">Score</span>
            </div>
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="border-none shadow-sm bg-emerald-50/50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-emerald-600 uppercase tracking-wider">Correct</p>
                  <p className="text-3xl font-black text-emerald-700">{result.is_reviewed ? result.total_correct : 0}</p>
                </div>
                <CheckCircle2 className="w-10 h-10 text-emerald-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-rose-50/50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-rose-600 uppercase tracking-wider">Incorrect</p>
                  <p className="text-3xl font-black text-rose-700">{result.is_reviewed ? result.total_wrong : 0}</p>
                </div>
                <XCircle className="w-10 h-10 text-rose-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-blue-50/50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider">Attempted</p>
                  <p className="text-3xl font-black text-blue-700">{result.total_attempted}</p>
                </div>
                <Target className="w-10 h-10 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-amber-50/50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-amber-600 uppercase tracking-wider">Not Attempted</p>
                  <p className="text-3xl font-black text-amber-700">{result.total_questions - result.total_attempted}</p>
                </div>
                <AlertCircle className="w-10 h-10 text-amber-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Section Breakdown */}
        <Card className="border-none shadow-sm">
          <CardHeader className="border-b border-gray-50">
            <CardTitle className="flex items-center">
              <BarChart3 className="w-5 h-5 mr-2 text-indigo-600" />
              Section Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-gray-50">
            {result.section_wise_score && Object.keys(result.section_wise_score).length > 0 ? (
              Object.entries(result.section_wise_score).map(([name, data]: [string, any]) => (
                <div key={name} className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-gray-900">{name}</h3>
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      {result.is_reviewed ? (
                        <>
                          <span>Score: {data.earned_score} / {data.max_score}</span>
                          <Badge variant={data.passed ? 'outline' : 'secondary'} className={data.passed ? 'bg-emerald-50 text-emerald-700' : ''}>
                            {data.passed ? 'Passed' : 'Failed'}
                          </Badge>
                        </>
                      ) : (
                        <div className="flex items-center space-x-4">
                          <span className="flex items-center">
                            <Target className="w-3.5 h-3.5 mr-1 text-blue-500" />
                            Attempted: {data.attempted_count || 0}
                          </span>
                          <span className="flex items-center">
                            <AlertCircle className="w-3.5 h-3.5 mr-1 text-amber-500" />
                            Not Attempted: {data.total_questions - (data.attempted_count || 0)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-6">
                    <div className="text-right">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                        {result.is_reviewed ? 'Percentage' : 'Status'}
                      </p>
                      <p className="text-2xl font-black text-indigo-600">
                        {result.is_reviewed ? `${data.percentage.toFixed(1)}%` : 'Recorded'}
                      </p>
                    </div>
                    <div className="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-1000 ${result.is_reviewed ? (data.passed ? 'bg-indigo-600' : 'bg-rose-500') : 'bg-indigo-400'}`}
                        style={{ width: result.is_reviewed ? `${data.percentage}%` : '100%' }}
                      />
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-gray-500">
                No section breakdown available.
              </div>
            )}
          </CardContent>
        </Card>

        <div className="text-center pb-12">
          <p className="text-gray-500 mb-6">
            {result.is_reviewed 
              ? 'Your assessment has been reviewed by the company. Here is your result.' 
              : 'Your assessment has been sent to the company for review.'}
          </p>
          <Button size="lg" onClick={() => router.push('/dashboard/student/applications')}>
            Return to Dashboard
          </Button>
        </div>
      </div>
    </DashboardLayout>
  );
}
