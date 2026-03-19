'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { 
  ArrowLeft, 
  Upload, 
  FileText, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  Download,
  Info,
  Layers
} from 'lucide-react';
import { getErrorMessage } from '@/utils/error';

interface QuestionBank {
  id: string;
  name: string;
  category: string;
}

export default function McqUploadPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [banks, setBanks] = useState<QuestionBank[]>([]);
  const [selectedBank, setSelectedBank] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    const fetchBanks = async () => {
      try {
        const response = await api.get('/assessment/question-banks/');
        setBanks(response.data.banks || []);
      } catch (err) {
        console.error('Failed to fetch banks:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchBanks();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError('');
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setError('');
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);
    if (selectedBank) {
      formData.append('question_bank_id', selectedBank);
    }

    try {
      const response = await api.post('/assessment/mcq/upload/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setResult(response.data);
    } catch (err: any) {
      setError(getErrorMessage(err) || 'Failed to upload questions');
    } finally {
      setUploading(false);
    }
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

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => router.back()} className="group">
            <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
            Back to Assessments
          </Button>
          <h1 className="text-2xl font-bold">Upload MCQ Questions</h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>File Upload</CardTitle>
                <CardDescription>Upload your question bank in Excel (.xlsx) or CSV format.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpload} className="space-y-6">
                  <div className="border-2 border-dashed border-gray-200 rounded-2xl p-12 text-center space-y-4 hover:border-indigo-400 transition-colors bg-gray-50/50">
                    <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto text-indigo-600">
                      <FileText className="w-8 h-8" />
                    </div>
                    <div>
                      <p className="text-lg font-bold text-gray-900">{file ? file.name : 'Choose a file'}</p>
                      <p className="text-sm text-gray-500">Drag and drop your file here or click to browse</p>
                    </div>
                    <input
                      type="file"
                      id="fileInput"
                      className="hidden"
                      onChange={handleFileChange}
                      accept=".xlsx,.xls,.csv"
                    />
                    <Button 
                      type="button" 
                      variant="secondary" 
                      onClick={() => document.getElementById('fileInput')?.click()}
                    >
                      {file ? 'Change File' : 'Select File'}
                    </Button>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Link to Question Bank (Optional)</label>
                    <select
                      className="flex h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                    >
                      <option value="">No Question Bank</option>
                      {banks.map(bank => (
                        <option key={bank.id} value={bank.id}>{bank.name} ({bank.category})</option>
                      ))}
                    </select>
                  </div>

                  {error && (
                    <div className="p-4 rounded-xl bg-red-50 text-red-600 text-sm flex items-start space-x-2 border border-red-100">
                      <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <Button 
                    type="submit" 
                    variant="primary" 
                    className="w-full h-12 text-lg font-bold shadow-lg shadow-indigo-100"
                    disabled={!file}
                    loading={uploading}
                  >
                    Upload Questions <Upload className="ml-2 w-5 h-5" />
                  </Button>
                </form>
              </CardContent>
            </Card>

            {result && (
              <Card className="border-emerald-200 bg-emerald-50">
                <CardHeader>
                  <CardTitle className="text-emerald-900 flex items-center">
                    <CheckCircle2 className="w-5 h-5 mr-2 text-emerald-500" />
                    Upload Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-white rounded-xl shadow-sm border border-emerald-100">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Total Rows</p>
                      <p className="text-2xl font-black text-emerald-700">{result.total_rows}</p>
                    </div>
                    <div className="text-center p-4 bg-white rounded-xl shadow-sm border border-emerald-100">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Created</p>
                      <p className="text-2xl font-black text-emerald-700">{result.created}</p>
                    </div>
                    <div className="text-center p-4 bg-white rounded-xl shadow-sm border border-emerald-100">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Failed</p>
                      <p className="text-2xl font-black text-rose-600">{result.failed}</p>
                    </div>
                    <div className="text-center p-4 bg-white rounded-xl shadow-sm border border-emerald-100">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Pool Size</p>
                      <p className="text-2xl font-black text-indigo-600">{result.question_ids?.length || 0}</p>
                    </div>
                  </div>
                  {result.errors && result.errors.length > 0 && (
                    <div className="mt-4 p-4 bg-white rounded-xl border border-emerald-100 max-h-40 overflow-y-auto">
                      <p className="text-sm font-bold text-rose-600 mb-2">Errors Details:</p>
                      <ul className="space-y-1">
                        {result.errors.map((err: any, idx: number) => (
                          <li key={idx} className="text-xs text-gray-600 flex items-start space-x-2">
                            <span className="font-bold text-gray-400">Row {err.row}:</span>
                            <span>{err.error}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <Button variant="primary" className="w-full" onClick={() => router.push('/dashboard/company/assessment')}>
                    Go to Assessments
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center">
                  <Info className="w-4 h-4 mr-2 text-indigo-600" />
                  Instructions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-gray-600">
                <p>Your file must contain the following columns:</p>
                <ul className="space-y-2">
                  {['question_text', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_option', 'difficulty', 'section_name'].map(col => (
                    <li key={col} className="flex items-center space-x-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                      <code className="bg-gray-100 px-1.5 py-0.5 rounded text-indigo-600 font-bold">{col}</code>
                    </li>
                  ))}
                </ul>
                <div className="pt-4 border-t border-gray-50">
                  <p className="mb-3 font-semibold text-gray-900">Download Template</p>
                  <Button variant="secondary" className="w-full text-xs h-10">
                    <Download className="w-3 h-3 mr-2" /> Download Sample File
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-indigo-50 border-none shadow-none">
              <CardContent className="pt-6 space-y-4 text-center">
                <Layers className="w-10 h-10 text-indigo-400 mx-auto" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-indigo-900">Centralized Pool</p>
                  <p className="text-xs text-indigo-700">Questions uploaded will be added to your company's private question pool.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
