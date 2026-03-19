'use client';

import React, { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/services/api';
import { 
  ArrowLeft, 
  Users, 
  Search, 
  BarChart, 
  AlertTriangle,
  Loader2,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  Calendar,
  Mail,
  Filter,
  Download,
  FileSpreadsheet,
  FileText
} from 'lucide-react';

interface Attempt {
  id: string;
  student_name: string;
  student_email: string;
  status: string;
  is_submitted: boolean;
  created_at: string;
  final_percentage: number | null;
  integrity_score: number;
}

export default function AssessmentAttemptsPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();
  
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (id) {
      fetchAttempts();
    }
  }, [id]);

  const fetchAttempts = async () => {
    try {
      const response = await api.get(`/assessment/${id}/attempts/`);
      setAttempts(response.data);
    } catch (err) {
      console.error('Failed to fetch attempts:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format: 'csv' | 'xlsx' | 'json' | 'docx') => {
    try {
      const response = await api.get(`/assessment/${id}/results/export/`, {
        params: { format },
        responseType: format === 'json' ? 'json' : 'blob'
      });

      if (format === 'json') {
        const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `assessment_results_${id}.json`);
        document.body.appendChild(link);
        link.click();
        link.remove();
      } else {
        const extension = format === 'xlsx' ? 'xlsx' : format === 'docx' ? 'docx' : 'csv';
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `assessment_results_${id}.${extension}`);
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
    } catch (err) {
      console.error('Export failed:', err);
      alert('Failed to export results');
    }
  };

  const filteredAttempts = attempts.filter(a => 
    a.student_name.toLowerCase().includes(search.toLowerCase()) ||
    a.student_email.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <Button variant="ghost" size="sm" onClick={() => router.back()} className="-ml-2">
              <ArrowLeft className="w-4 h-4 mr-2" /> Back to Assessments
            </Button>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">Candidate Performance</h1>
            <p className="text-gray-500 font-medium">Monitoring {attempts.length} total attempts for this assessment.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 bg-indigo-50/50 p-1.5 rounded-2xl border border-indigo-100">
            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest px-3">Generate Report</p>
            <Button variant="ghost" size="sm" onClick={() => handleExport('csv')} className="h-9 px-3 text-indigo-600 hover:bg-white hover:shadow-sm rounded-xl">
              <Download className="w-4 h-4 mr-2" /> CSV
            </Button>
            <Button variant="ghost" size="sm" onClick={() => handleExport('xlsx')} className="h-9 px-3 text-indigo-600 hover:bg-white hover:shadow-sm rounded-xl">
              <FileSpreadsheet className="w-4 h-4 mr-2" /> Excel
            </Button>
            <Button variant="ghost" size="sm" onClick={() => handleExport('json')} className="h-9 px-3 text-indigo-600 hover:bg-white hover:shadow-sm rounded-xl">
              <FileText className="w-4 h-4 mr-2" /> JSON
            </Button>
            <Button variant="ghost" size="sm" onClick={() => handleExport('docx')} className="h-9 px-3 text-indigo-600 hover:bg-white hover:shadow-sm rounded-xl">
              <FileText className="w-4 h-4 mr-2" /> Word
            </Button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            />
          </div>
          <Button variant="secondary" className="font-bold">
            <Filter className="w-4 h-4 mr-2" /> Filter
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {filteredAttempts.length === 0 ? (
            <Card className="py-20 border-dashed border-2 text-center space-y-4">
              <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto text-gray-300">
                <Users className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold">No candidates found</h3>
              <p className="text-gray-500 max-w-sm mx-auto">Either no one has taken the test yet or your search query matches no one.</p>
            </Card>
          ) : (
            filteredAttempts.map((attempt) => (
              <Card key={attempt.id} className="hover:shadow-md transition-shadow overflow-hidden group border-none shadow-sm">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-start space-x-4">
                      <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-black text-lg border border-indigo-100">
                        {attempt.student_name.charAt(0)}
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-xl font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">
                          {attempt.student_name}
                        </h3>
                        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                          <div className="flex items-center">
                            <Mail className="w-4 h-4 mr-1.5 text-gray-400" />
                            {attempt.student_email}
                          </div>
                          <div className="flex items-center">
                            <Calendar className="w-4 h-4 mr-1.5 text-gray-400" />
                            {new Date(attempt.created_at).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-8 md:gap-12">
                      <div className="text-center">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Score</p>
                        <p className={`text-2xl font-black ${
                          attempt.final_percentage !== null && attempt.final_percentage >= 70 ? 'text-emerald-600' :
                          attempt.final_percentage !== null && attempt.final_percentage >= 40 ? 'text-amber-600' :
                          'text-rose-600'
                        }`}>
                          {attempt.final_percentage !== null ? `${attempt.final_percentage}%` : '---'}
                        </p>
                      </div>

                      <div className="text-center">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Integrity</p>
                        <div className="flex items-center justify-center space-x-1.5">
                          {attempt.integrity_score >= 90 ? (
                            <ShieldCheck className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <ShieldAlert className="w-4 h-4 text-amber-500" />
                          )}
                          <p className={`text-xl font-bold ${
                            attempt.integrity_score >= 90 ? 'text-emerald-700' : 'text-amber-700'
                          }`}>
                            {attempt.integrity_score}%
                          </p>
                        </div>
                      </div>

                      <div className="hidden md:flex flex-col justify-center items-end">
                        <Badge variant={attempt.is_submitted ? 'outline' : 'secondary'} className={
                          attempt.is_submitted ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : ''
                        }>
                          {attempt.is_submitted ? 'Submitted' : 'Active'}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex items-center justify-end">
                      <Button variant="ghost" className="hover:bg-indigo-50 hover:text-indigo-600 rounded-xl px-4 py-6" onClick={() => router.push(`/dashboard/company/assessment/attempts/${attempt.id}`)}>
                        <ChevronRight className="w-5 h-5" />
                      </Button>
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
