'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { 
  ArrowLeft, 
  Download, 
  FileSpreadsheet, 
  BarChart, 
  Search, 
  Filter,
  Loader2,
  FileText,
  CheckCircle2
} from 'lucide-react';
import Link from 'next/link';

interface Assessment {
  id: string;
  title: string;
  category: string;
}

export default function GeneralResultsPage() {
  const router = useRouter();
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAssessment, setSelectedAssessment] = useState<string>('');
  const [format, setFormat] = useState<'csv' | 'xlsx' | 'json' | 'docx'>('csv');
  const [exporting, setExporting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchAssessments = async () => {
      try {
        const response = await api.get('/assessment/');
        setAssessments(response.data);
      } catch (err) {
        console.error('Failed to fetch assessments:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAssessments();
  }, []);

  const handleExport = async () => {
    if (!selectedAssessment) {
      alert('Please select an assessment first');
      return;
    }
    
    setExporting(true);
    try {
      const response = await api.get(`/assessment/${selectedAssessment}/results/export/`, {
        params: { format },
        responseType: format === 'json' ? 'json' : 'blob'
      });

      if (format === 'json') {
        const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `results_${selectedAssessment}.json`);
        document.body.appendChild(link);
        link.click();
        link.remove();
      } else {
        const extension = format === 'xlsx' ? 'xlsx' : format === 'docx' ? 'docx' : 'csv';
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `results_${selectedAssessment}.${extension}`);
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
    } catch (err) {
      console.error('Export failed:', err);
      alert('Failed to export results');
    } finally {
      setExporting(false);
    }
  };

  const filteredAssessments = assessments.filter(a => 
    a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedAssessmentData = assessments.find(a => a.id === selectedAssessment);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
          <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
          <p className="text-gray-500 font-medium animate-pulse">Loading assessments...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-4">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => router.back()} 
              className="group -ml-2 text-gray-500 hover:text-indigo-600"
            >
              <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" /> 
              Back
            </Button>
            <div>
              <h1 className="text-4xl font-black text-gray-900 tracking-tight">Export Results</h1>
              <p className="text-lg text-gray-500 font-medium mt-1">
                Download and analyze candidate performance data.
              </p>
            </div>
          </div>
          
          <div className="hidden lg:flex items-center space-x-2 bg-indigo-50 px-4 py-2 rounded-2xl border border-indigo-100">
            <div className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse" />
            <span className="text-sm font-bold text-indigo-700 uppercase tracking-wider">
              {assessments.length} Assessments Available
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Selection */}
          <div className="lg:col-span-7 space-y-6">
            <Card className="border-none shadow-sm overflow-hidden bg-white">
              <CardHeader className="border-b border-gray-50 bg-gray-50/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600">
                      <Search className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-bold">1. Select Assessment</CardTitle>
                      <CardDescription>Choose the test data you want to export.</CardDescription>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="relative group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-indigo-600 transition-colors" />
                  <input 
                    type="text"
                    placeholder="Search assessments by title or category..." 
                    className="w-full pl-12 h-14 text-lg rounded-2xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-indigo-50 transition-all outline-none border-2 focus:border-indigo-500"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                  {filteredAssessments.length === 0 ? (
                    <div className="py-12 text-center space-y-3 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-100">
                      <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto text-gray-300">
                        <Filter className="w-6 h-6" />
                      </div>
                      <p className="text-gray-500 font-medium">No assessments match your search.</p>
                    </div>
                  ) : (
                    filteredAssessments.map(a => (
                      <button
                        key={a.id}
                        onClick={() => setSelectedAssessment(a.id)}
                        className={`flex items-center justify-between p-4 rounded-2xl border-2 transition-all text-left group ${
                          selectedAssessment === a.id 
                          ? 'border-indigo-600 bg-indigo-50 shadow-md ring-4 ring-indigo-50' 
                          : 'border-gray-50 hover:border-indigo-200 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center space-x-4">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg transition-colors ${
                            selectedAssessment === a.id ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-500 group-hover:bg-indigo-100 group-hover:text-indigo-600'
                          }`}>
                            {a.title.charAt(0)}
                          </div>
                          <div>
                            <p className={`font-bold text-lg transition-colors ${selectedAssessment === a.id ? 'text-indigo-900' : 'text-gray-900'}`}>
                              {a.title}
                            </p>
                            <p className="text-sm font-medium text-gray-500 uppercase tracking-widest">{a.category}</p>
                          </div>
                        </div>
                        {selectedAssessment === a.id && (
                          <div className="w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center text-white">
                            <CheckCircle2 className="w-4 h-4" />
                          </div>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Format & Export */}
          <div className="lg:col-span-5 space-y-6">
            <Card className={`border-none shadow-sm transition-all duration-500 ${!selectedAssessment ? 'opacity-50 grayscale' : 'opacity-100'}`}>
              <CardHeader className="border-b border-gray-50 bg-gray-50/30">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600">
                    <Download className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-xl font-bold">2. Export Options</CardTitle>
                    <CardDescription>Configure your report format.</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-8">
                <div className="space-y-4">
                  <label className="text-sm font-black text-gray-400 uppercase tracking-[0.2em]">File Format</label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { id: 'csv', label: 'CSV', icon: Download, color: 'indigo', desc: 'Spreadsheets' },
                      { id: 'xlsx', label: 'Excel', icon: FileSpreadsheet, color: 'indigo', desc: 'Workbooks' },
                      { id: 'json', label: 'JSON', icon: FileText, color: 'indigo', desc: 'Raw Data' },
                      { id: 'docx', label: 'Word', icon: FileText, color: 'indigo', desc: 'Reports' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        disabled={!selectedAssessment}
                        onClick={() => setFormat(f.id as any)}
                        className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all space-y-2 ${
                          format === f.id 
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-lg shadow-indigo-100' 
                          : 'border-gray-100 hover:border-indigo-200 text-gray-600 bg-white'
                        }`}
                      >
                        <f.icon className={`w-6 h-6 ${format === f.id ? 'text-white' : 'text-indigo-600'}`} />
                        <div className="text-center">
                          <p className="text-sm font-black tracking-tight">{f.label}</p>
                          <p className={`text-[10px] font-bold uppercase tracking-widest ${format === f.id ? 'text-indigo-100' : 'text-gray-400'}`}>
                            {f.desc}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {selectedAssessmentData && (
                  <div className="bg-indigo-50 rounded-2xl p-4 border border-indigo-100 space-y-3 animate-in fade-in slide-in-from-bottom-2">
                    <h4 className="text-xs font-black text-indigo-900 uppercase tracking-widest">Report Preview</h4>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-indigo-700/70 font-medium">Selected Assessment:</span>
                      <span className="text-indigo-900 font-black">{selectedAssessmentData.title}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-indigo-700/70 font-medium">Format:</span>
                      <span className="text-indigo-900 font-black uppercase">{format}</span>
                    </div>
                  </div>
                )}

                <Button 
                  onClick={handleExport} 
                  variant="primary" 
                  size="lg" 
                  className="w-full h-16 text-xl font-black shadow-xl shadow-indigo-100 rounded-2xl group transition-all hover:scale-[1.02] active:scale-[0.98]"
                  loading={exporting}
                  disabled={!selectedAssessment}
                >
                  Generate Report 
                  <Download className="ml-3 w-6 h-6 group-hover:translate-y-1 transition-transform" />
                </Button>
              </CardContent>
            </Card>

            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex items-start space-x-4">
              <div className="bg-indigo-50 p-3 rounded-2xl text-indigo-600">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-black text-gray-900 tracking-tight">Pro Tip</h4>
                <p className="text-gray-500 text-sm font-medium leading-relaxed mt-1">
                  You can also export results for a specific assessment directly from its performance dashboard for quicker access.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

