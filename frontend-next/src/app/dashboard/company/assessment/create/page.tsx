'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { api } from '@/services/api';
import { 
  ArrowLeft, 
  Save, 
  Calendar, 
  Clock, 
  FileText, 
  AlertCircle,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { getErrorMessage } from '@/utils/error';

interface Blueprint {
  id: string;
  name: string;
  role_name: string;
  total_duration_minutes: number;
}

export default function CreateAssessmentPage() {
  const router = useRouter();
  const [blueprints, setBlueprints] = useState<Blueprint[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    blueprint_id: '',
    start_time: '',
    end_time: '',
    max_attempts: 1,
    instructions: '',
    category: 'General',
    subject: '',
    exam_type: 'Placement',
    negative_marking: false,
    negative_marking_ratio: 0.25,
    shuffle_questions: true,
    shuffle_options: true,
    show_result_immediately: true,
    allow_review: true,
    is_public: false,
  });

  useEffect(() => {
    const fetchBlueprints = async () => {
      try {
        const response = await api.get('/assessment/blueprints/');
        setBlueprints(response.data);
      } catch (err) {
        console.error('Failed to fetch blueprints:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchBlueprints();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const payload = {
        ...formData,
        start_time: new Date(formData.start_time).toISOString(),
        end_time: new Date(formData.end_time).toISOString(),
      };
      await api.post('/assessment/', payload);
      setSuccess(true);
      setTimeout(() => router.push('/dashboard/company/assessment'), 2000);
    } catch (err: any) {
      setError(getErrorMessage(err) || 'Failed to create assessment');
    } finally {
      setSubmitting(false);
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
      <div className="max-w-5xl mx-auto space-y-8 pb-20">
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => router.back()} className="group">
            <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
            Back to Assessments
          </Button>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">New Assessment</h1>
        </div>

        {success ? (
          <Card className="border-emerald-200 bg-emerald-50">
            <CardContent className="py-12 text-center space-y-4">
              <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto" />
              <h2 className="text-2xl font-bold text-emerald-900">Assessment Created!</h2>
              <p className="text-emerald-700">Redirecting you back to the dashboard...</p>
            </CardContent>
          </Card>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="md:col-span-2 space-y-6">
                <Card className="border-none shadow-sm overflow-hidden">
                  <div className="h-2 bg-indigo-600 w-full" />
                  <CardHeader>
                    <CardTitle>Assessment Details</CardTitle>
                    <CardDescription>Basic information about this hiring test.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6 pt-4">
                    <Input
                      label="Assessment Title"
                      placeholder="e.g., Software Engineer Screening Test"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      required
                    />
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Description</label>
                      <textarea
                        className="flex min-h-[100px] w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        placeholder="Provide details about the test..."
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Instructions for Candidates</label>
                      <textarea
                        className="flex min-h-[100px] w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        placeholder="What should candidates know before starting?"
                        value={formData.instructions}
                        onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-none shadow-sm overflow-hidden">
                  <CardHeader className="border-b border-gray-50">
                    <CardTitle className="flex items-center text-lg">
                      <Calendar className="w-5 h-5 mr-2 text-indigo-600" />
                      Timing & Availability
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6">
                    <Input
                      label="Start Time"
                      type="datetime-local"
                      value={formData.start_time}
                      onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                      required
                    />
                    <Input
                      label="End Time"
                      type="datetime-local"
                      value={formData.end_time}
                      onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                      required
                    />
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                <Card className="border-none shadow-sm overflow-hidden">
                  <CardHeader className="bg-gray-50/50 border-b border-gray-100">
                    <CardTitle className="text-lg">Configuration</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6 pt-6">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">Select Blueprint</label>
                      <select
                        className="flex h-12 w-full rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all appearance-none cursor-pointer"
                        value={formData.blueprint_id}
                        onChange={(e) => setFormData({ ...formData, blueprint_id: e.target.value })}
                        required
                      >
                        <option value="">Select a blueprint...</option>
                        {blueprints.map(bp => (
                          <option key={bp.id} value={bp.id}>{bp.name} ({bp.role_name})</option>
                        ))}
                      </select>
                      <p className="text-[10px] text-gray-400 font-medium leading-tight">Blueprints define the test structure and duration.</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <Input
                        label="Category"
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        placeholder="e.g. SDE-1"
                      />
                      <Input
                        label="Exam Type"
                        value={formData.exam_type}
                        onChange={(e) => setFormData({ ...formData, exam_type: e.target.value })}
                        placeholder="e.g. Entrance"
                      />
                    </div>

                    <div className={`p-4 rounded-2xl border-2 transition-all group ${formData.negative_marking ? 'border-indigo-600 bg-indigo-50/50' : 'border-gray-100 bg-gray-50/50'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-sm font-black text-gray-900 uppercase tracking-tight">Negative Marking</label>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, negative_marking: !formData.negative_marking })}
                          className={`w-10 h-5 rounded-full relative transition-colors ${formData.negative_marking ? 'bg-indigo-600' : 'bg-gray-300'}`}
                        >
                          <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${formData.negative_marking ? 'right-1' : 'left-1'}`} />
                        </button>
                      </div>
                      {formData.negative_marking && (
                        <div className="flex items-center space-x-3 mt-3 animate-in slide-in-from-top-2 duration-200">
                          <span className="text-xs font-bold text-gray-500">Ratio:</span>
                          <input
                            type="number"
                            step="0.01"
                            className="flex-1 h-8 rounded-lg border border-gray-200 px-3 text-sm text-center focus:ring-2 focus:ring-indigo-500 outline-none"
                            value={formData.negative_marking_ratio}
                            onChange={(e) => setFormData({ ...formData, negative_marking_ratio: parseFloat(e.target.value) })}
                          />
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 bg-gray-50/50 p-4 rounded-2xl border border-gray-100">
                      {[
                        { key: 'shuffle_questions', label: 'Shuffle Questions' },
                        { key: 'shuffle_options', label: 'Shuffle Options' },
                        { key: 'show_result_immediately', label: 'Show Results' },
                        { key: 'allow_review', label: 'Allow Review' },
                        { key: 'is_public', label: 'Make Public' }
                      ].map((item) => (
                        <div key={item.key} className="flex items-center justify-between py-1">
                          <label className="text-xs font-black text-gray-600 uppercase tracking-tight">{item.label}</label>
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, [item.key]: !formData[item.key as keyof typeof formData] })}
                            className={`w-8 h-4 rounded-full relative transition-colors ${formData[item.key as keyof typeof formData] ? 'bg-indigo-600' : 'bg-gray-200'}`}
                          >
                            <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${formData[item.key as keyof typeof formData] ? 'right-0.5' : 'left-0.5'}`} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <Input
                      label="Max Attempts"
                      type="number"
                      min="1"
                      value={formData.max_attempts || ''}
                      onChange={(e) => setFormData({ ...formData, max_attempts: e.target.value === '' ? 1 : parseInt(e.target.value) })}
                      required
                    />
                  </CardContent>
                </Card>

                {error && (
                  <div className="p-4 rounded-2xl bg-red-50 text-red-600 text-sm flex items-start space-x-3 border border-red-100">
                    <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <Button 
                  type="submit" 
                  variant="primary" 
                  className="w-full h-14 text-xl font-black shadow-xl shadow-indigo-100 rounded-2xl"
                  loading={submitting}
                >
                  Create Test <Save className="ml-2 w-6 h-6" />
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
