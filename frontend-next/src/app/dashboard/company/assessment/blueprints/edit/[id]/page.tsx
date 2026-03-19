'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { api } from '@/services/api';
import { 
  ArrowLeft, 
  Save, 
  Plus, 
  Trash2, 
  AlertCircle,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { getErrorMessage } from '@/utils/error';

interface Section {
  section_name: string;
  section_type: string;
  question_bank_id?: string;
  weightage: number;
  duration_minutes: number;
  question_count: number;
  cutoff_percentage: number;
}

export default function EditBlueprintPage() {
  const router = useRouter();
  const params = useParams();
  const blueprintId = params.id as string;
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [questionBanks, setQuestionBanks] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    role_name: '',
    description: '',
    total_duration_minutes: 60,
  });

  const [sections, setSections] = useState<Section[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [banksRes, bpRes] = await Promise.all([
          api.get('/assessment/question-banks/'),
          api.get(`/assessment/blueprints/${blueprintId}/`)
        ]);
        
        setQuestionBanks(banksRes.data.banks || []);
        
        const bp = bpRes.data;
        setFormData({
          name: bp.name,
          role_name: bp.role_name,
          description: bp.description || '',
          total_duration_minutes: bp.total_duration_minutes,
        });
        
        setSections(bp.sections.map((s: any) => ({
          section_name: s.section_name,
          section_type: s.section_type,
          question_bank_id: s.question_bank_id || '',
          weightage: s.weightage,
          duration_minutes: s.duration_minutes,
          question_count: s.question_count,
          cutoff_percentage: s.cutoff_percentage || 0,
        })));
        
      } catch (err) {
        console.error('Failed to fetch blueprint data:', err);
        setError('Failed to load blueprint data');
      } finally {
        setLoading(false);
      }
    };
    
    if (blueprintId) {
      fetchData();
    }
  }, [blueprintId]);

  const addSection = () => {
    setSections([...sections, {
      section_name: '',
      section_type: 'technical_mcq',
      question_bank_id: '',
      weightage: 0,
      duration_minutes: 0,
      question_count: 0,
      cutoff_percentage: 0,
    }]);
  };

  const removeSection = (index: number) => {
    setSections(sections.filter((_, i) => i !== index));
  };

  const updateSection = (index: number, field: keyof Section, value: any) => {
    const updated = [...sections];
    let finalValue = value;
    if (['weightage', 'duration_minutes', 'question_count', 'cutoff_percentage'].includes(field)) {
      finalValue = value === '' ? 0 : value;
    }
    updated[index] = { ...updated[index], [field]: finalValue };
    setSections(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const payload = {
        ...formData,
        sections,
      };
      await api.put(`/assessment/blueprints/${blueprintId}/`, payload);
      setSuccess(true);
      setTimeout(() => router.push('/dashboard/company/assessment?tab=blueprints'), 2000);
    } catch (err: any) {
      setError(getErrorMessage(err) || 'Failed to update blueprint');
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
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Edit Blueprint</h1>
        </div>

        {success ? (
          <Card className="border-emerald-200 bg-emerald-50">
            <CardContent className="py-12 text-center space-y-4">
              <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto" />
              <h2 className="text-2xl font-bold text-emerald-900">Blueprint Updated!</h2>
              <p className="text-emerald-700">Redirecting you back to the dashboard...</p>
            </CardContent>
          </Card>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-8">
            <Card className="border-none shadow-sm overflow-hidden">
              <div className="h-2 bg-indigo-600 w-full" />
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
                <CardDescription>Overall details for the assessment structure.</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                <div className="space-y-6">
                  <Input
                    label="Blueprint Name"
                    placeholder="e.g., Senior SDE Assessment"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                  <Input
                    label="Target Role"
                    placeholder="e.g., Software Development Engineer"
                    value={formData.role_name}
                    onChange={(e) => setFormData({ ...formData, role_name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-6">
                  <Input
                    label="Total Duration (minutes)"
                    type="number"
                    value={formData.total_duration_minutes || ''}
                    onChange={(e) => setFormData({ ...formData, total_duration_minutes: e.target.value === '' ? 0 : parseInt(e.target.value) })}
                    required
                  />
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Description</label>
                    <textarea
                      className="flex min-h-[40px] w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Enter a brief description of this blueprint..."
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <div id="sections" className="space-y-6 scroll-mt-20">
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-gray-50">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Sections Configuration</h2>
                  <p className="text-sm text-gray-500">Define the questions and timing for each part of the test.</p>
                </div>
                <Button type="button" variant="primary" size="sm" onClick={addSection}>
                  <Plus className="w-4 h-4 mr-2" /> Add Section
                </Button>
              </div>

              {sections.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                  <p className="text-gray-500">No sections added yet. Click "Add Section" to get started.</p>
                </div>
              ) : (
                sections.map((section, index) => (
                  <Card key={index} className="relative overflow-hidden group hover:border-indigo-200 transition-all border-none shadow-sm">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-indigo-600" />
                    <CardContent className="pt-8">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                      <div className="md:col-span-2">
                        <Input
                          label="Section Name"
                          placeholder="e.g. Quantitative"
                          value={section.section_name}
                          onChange={(e) => updateSection(index, 'section_name', e.target.value)}
                          required
                        />
                      </div>
                      <div className="md:col-span-2">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold uppercase text-gray-400 tracking-wider">Type</label>
                          <select
                            className="flex h-13 w-full rounded-2xl border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                            value={section.section_type}
                            onChange={(e) => updateSection(index, 'section_type', e.target.value)}
                            required
                          >
                            <option value="aptitude">Aptitude</option>
                            <option value="quantitative">Quantitative</option>
                            <option value="technical_mcq">Technical MCQ</option>
                            <option value="coding">Coding</option>
                          </select>
                        </div>
                      </div>
                      <div className="md:col-span-2">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold uppercase text-gray-400 tracking-wider">Question Bank</label>
                          <select
                            className="flex h-13 w-full rounded-2xl border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                            value={section.question_bank_id || ''}
                            onChange={(e) => updateSection(index, 'question_bank_id', e.target.value || null)}
                          >
                            <option value="">Any available pool</option>
                            {questionBanks.map(bank => (
                              <option key={bank.id} value={bank.id}>{bank.name}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="md:col-span-1">
                        <Input
                          label="Weight%"
                          type="number"
                          className="text-center px-1"
                          value={section.weightage || ''}
                          onChange={(e) => updateSection(index, 'weightage', e.target.value === '' ? 0 : parseFloat(e.target.value))}
                          required
                        />
                      </div>
                      <div className="md:col-span-1">
                        <Input
                          label="Ques"
                          type="number"
                          className="text-center px-1"
                          value={section.question_count || ''}
                          onChange={(e) => updateSection(index, 'question_count', e.target.value === '' ? 0 : parseInt(e.target.value))}
                          required
                        />
                      </div>
                      <div className="md:col-span-1">
                        <Input
                          label="Mins"
                          type="number"
                          className="text-center px-1"
                          value={section.duration_minutes || ''}
                          onChange={(e) => updateSection(index, 'duration_minutes', e.target.value === '' ? 0 : parseInt(e.target.value))}
                          required
                        />
                      </div>
                      <div className="md:col-span-2">
                        <div className="flex items-end space-x-2">
                          <div className="flex-1">
                            <Input
                              label="Cutoff %"
                              type="number"
                              className="text-center px-2"
                              value={section.cutoff_percentage || ''}
                              onChange={(e) => updateSection(index, 'cutoff_percentage', e.target.value === '' ? 0 : parseFloat(e.target.value))}
                              required
                            />
                          </div>
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="icon" 
                            className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 h-13 w-13 rounded-2xl flex-shrink-0"
                            onClick={() => removeSection(index)}
                            disabled={sections.length === 1}
                          >
                            <Trash2 className="w-5 h-5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>

            <div className="flex flex-col items-center justify-center space-y-4 pt-12 border-t border-gray-100">
              {error && (
                <div className="p-4 rounded-xl bg-red-50 text-red-600 text-sm flex items-start space-x-2 border border-red-100 max-w-md w-full">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              <div className="flex items-center space-x-4 w-full max-w-md">
                <Button 
                  type="button"
                  variant="outline"
                  className="flex-1 h-12 text-lg font-bold rounded-2xl"
                  onClick={() => router.back()}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  variant="primary" 
                  className="flex-[2] h-12 text-lg font-bold shadow-xl shadow-indigo-100 rounded-2xl"
                  loading={submitting}
                >
                  Update Blueprint <Save className="ml-2 w-5 h-5" />
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
