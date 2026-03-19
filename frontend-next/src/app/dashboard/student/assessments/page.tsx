'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Button, cn } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/services/api';
import { 
  FileText, 
  BarChart3, 
  Calendar,
  Clock,
  ArrowRight,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertCircle
} from 'lucide-react';
import Link from 'next/link';

interface Attempt {
  id: string;
  assessment_id: string;
  application_id?: number;
  assessment_title: string;
  status: string;
  is_submitted: boolean;
  created_at: string;
  final_percentage?: number;
}

export default function StudentAssessmentsPage() {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAttempts = async () => {
      try {
        // We need an endpoint to list student attempts. 
        // For now, I'll use a placeholder or filter from assessments
        const response = await api.get('/assessment/student/attempts/');
        setAttempts(response.data);
      } catch (err) {
        console.error('Failed to fetch attempts:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAttempts();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">My Assessments</h1>
          <p className="text-gray-500 font-medium">View your test history and performance breakdown.</p>
        </div>

        <div className="grid grid-cols-1 gap-6">
          {attempts.length === 0 ? (
            <Card className="py-20 border-dashed border-2 text-center space-y-4">
              <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto text-gray-300">
                <FileText className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold">No assessments taken yet</h3>
              <p className="text-gray-500 max-w-sm mx-auto">Apply for jobs with assessments to see them here.</p>
              <Link href="/dashboard/student/jobs">
                <Button variant="primary">Browse Jobs</Button>
              </Link>
            </Card>
          ) : (
            attempts.map((attempt) => (
              <Card key={attempt.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-start space-x-4">
                      <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
                        <FileText className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-xl font-bold text-gray-900">{attempt.assessment_title}</h3>
                        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                          <div className="flex items-center">
                            <Calendar className="w-4 h-4 mr-1.5" />
                            {new Date(attempt.created_at).toLocaleDateString()}
                          </div>
                          <div className="flex items-center">
                            <Badge 
                              variant={attempt.is_submitted ? 'outline' : 'secondary'} 
                              className={cn(
                                attempt.is_submitted ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 
                                attempt.status === 'assigned' ? 'bg-amber-50 text-amber-700 border-amber-100' : 
                                'bg-blue-50 text-blue-700 border-blue-100'
                              )}
                            >
                              {attempt.is_submitted ? 'Completed' : 
                               attempt.status === 'assigned' ? 'Not Started' : 
                               'In Progress'}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-8">
                      {attempt.is_submitted && attempt.final_percentage !== undefined && (
                        <div className="text-right">
                          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Score</p>
                          <p className="text-3xl font-black text-indigo-600">{attempt.final_percentage}%</p>
                        </div>
                      )}
                      
                      {attempt.is_submitted ? (
                        <Link href={`/dashboard/student/assessment/results/${attempt.id}`}>
                          <Button variant="outline" className="font-bold">
                            View Result <BarChart3 className="ml-2 w-4 h-4" />
                          </Button>
                        </Link>
                      ) : attempt.status === 'assigned' ? (
                        <Link href={`/dashboard/student/assessment/${attempt.assessment_id}${attempt.application_id ? `?application_id=${attempt.application_id}` : ''}`}>
                          <Button variant="primary" className="font-bold">
                            Start Test <ArrowRight className="ml-2 w-4 h-4" />
                          </Button>
                        </Link>
                      ) : (
                        <Button variant="ghost" disabled className="font-bold text-gray-400">
                          Test in Progress <Clock className="ml-2 w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
