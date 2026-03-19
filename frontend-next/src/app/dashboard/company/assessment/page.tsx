'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/services/api';
import { 
  Plus, 
  FileText, 
  Settings, 
  BarChart, 
  Calendar,
  Clock,
  Layout,
  Upload,
  Database,
  Loader2,
  Users,
  X
} from 'lucide-react';
import Link from 'next/link';
import { Input } from '@/components/ui/Input';

interface Assessment {
  id: string;
  title: string;
  description: string;
  start_time: string;
  end_time: string;
  blueprint_name: string;
  duration_minutes: number;
  is_active: boolean;
  category?: string;
  question_count?: number;
  total_attempts?: number;
}

export default function CompanyAssessmentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as any) || 'assessments';
  
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [blueprints, setBlueprints] = useState<any[]>([]);
  const [questionBanks, setQuestionBanks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'assessments' | 'blueprints' | 'question-banks'>(initialTab);

  // Update tab if URL changes
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && (tab === 'assessments' || tab === 'blueprints' || tab === 'question-banks')) {
      setActiveTab(tab as any);
    }
  }, [searchParams]);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingAssessment, setEditingAssessment] = useState<Assessment | null>(null);
  const [isSubmitting, setIsEditSubmitting] = useState(false);

  const fetchAssessments = async () => {
    try {
      const response = await api.get('/assessment/');
      setAssessments(response.data);
    } catch (err) {
      console.error('Failed to fetch assessments:', err);
    }
  };

  const handleEditAssessment = (a: Assessment) => {
    setEditingAssessment(a);
    setIsEditModalOpen(true);
  };

  const handleUpdateAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAssessment) return;
    setIsEditSubmitting(true);
    try {
      await api.put(`/assessment/${editingAssessment.id}/`, {
        title: editingAssessment.title,
        description: editingAssessment.description,
        is_active: editingAssessment.is_active,
        category: editingAssessment.category,
      });
      setIsEditModalOpen(false);
      fetchAssessments();
    } catch (err) {
      console.error('Failed to update assessment:', err);
      alert('Failed to update assessment');
    } finally {
      setIsEditSubmitting(false);
    }
  };

  const handleEditBlueprint = (bp: any) => {
    router.push(`/dashboard/company/assessment/blueprints/edit/${bp.id}`);
  };

  const handleManageSections = (bp: any) => {
    router.push(`/dashboard/company/assessment/blueprints/edit/${bp.id}#sections`);
  };

  const handleEditQuestionBank = (bank: any) => {
    router.push(`/dashboard/company/assessment/question-banks/${bank.id}`);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        console.log('Fetching assessment data...');
        const [aRes, bRes, qRes] = await Promise.all([
          api.get('/assessment/').catch(e => { console.error('Assessments failed:', e); throw e; }),
          api.get('/assessment/blueprints/').catch(e => { console.error('Blueprints failed:', e); throw e; }),
          api.get('/assessment/question-banks/').catch(e => { console.error('Question Banks failed:', e); throw e; })
        ]);
        setAssessments(aRes.data);
        setBlueprints(bRes.data);
        setQuestionBanks(qRes.data.banks || []);
      } catch (err) {
        console.error('Failed to fetch data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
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

  const handleTabChange = (tab: 'assessments' | 'blueprints' | 'question-banks') => {
    setActiveTab(tab);
    router.push(`/dashboard/company/assessment?tab=${tab}`);
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight capitalize">
              {activeTab.replace('-', ' ')}
            </h1>
            <p className="text-gray-500 font-medium">Manage your {activeTab.replace('-', ' ')} and structure.</p>
          </div>
          <div className="flex items-center space-x-3">
            {activeTab === 'assessments' && (
              <>
                <Link href="/dashboard/company/assessment/upload">
                  <Button variant="outline">
                    <Upload className="w-4 h-4 mr-2" /> Upload MCQ
                  </Button>
                </Link>
                <Link href="/dashboard/company/assessment/create">
                  <Button variant="primary">
                    <Plus className="w-4 h-4 mr-2" /> New Assessment
                  </Button>
                </Link>
              </>
            )}
            {activeTab === 'blueprints' && (
              <Link href="/dashboard/company/assessment/blueprints/create">
                <Button variant="primary">
                  <Plus className="w-4 h-4 mr-2" /> New Blueprint
                </Button>
              </Link>
            )}
            {activeTab === 'question-banks' && (
              <Link href="/dashboard/company/assessment/question-banks/create">
                <Button variant="primary">
                  <Plus className="w-4 h-4 mr-2" /> New Question Bank
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center space-x-1 bg-gray-100 p-1 rounded-xl w-fit">
          <button
            onClick={() => handleTabChange('assessments')}
            className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${
              activeTab === 'assessments'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Assessments
          </button>
          <button
            onClick={() => handleTabChange('blueprints')}
            className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${
              activeTab === 'blueprints'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Blueprints
          </button>
          <button
            onClick={() => handleTabChange('question-banks')}
            className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${
              activeTab === 'question-banks'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Question Banks
          </button>
        </div>

        {activeTab === 'assessments' ? (
          <>
            {/* Quick Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="border-none shadow-sm bg-indigo-50/50">
            <CardContent className="pt-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 rounded-xl bg-indigo-600 text-white shadow-lg">
                  <Layout className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest">Active Tests</p>
                  <p className="text-2xl font-black text-gray-900">{assessments.filter(a => a.is_active).length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          {/* Add more stats... */}
        </div>

        {/* Assessments List */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {assessments.length === 0 ? (
            <Card className="col-span-full py-20 border-dashed border-2 text-center space-y-4">
              <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto text-gray-300">
                <FileText className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold">No assessments found</h3>
              <p className="text-gray-500 max-w-sm mx-auto">Create your first assessment to start screening candidates automatically.</p>
              <Link href="/dashboard/company/assessment/create">
                <Button variant="primary">Create Now</Button>
              </Link>
            </Card>
          ) : (
            assessments.map((a) => (
                <Card key={a.id} className="group hover:border-indigo-600 transition-all shadow-sm">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <CardTitle className="text-xl group-hover:text-indigo-600 transition-colors">{a.title}</CardTitle>
                        {a.category && (
                          <Badge variant="secondary" className="bg-gray-100 text-gray-600 text-[10px] font-bold uppercase tracking-widest border-none">
                            {a.category}
                          </Badge>
                        )}
                      </div>
                      <CardDescription className="text-gray-500 line-clamp-2">{a.description}</CardDescription>
                    </div>
                    <Badge variant={a.is_active ? 'outline' : 'secondary'}>
                      {a.is_active ? 'Active' : 'Draft'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-50">
                    <div className="flex items-center text-sm text-gray-500">
                      <Clock className="w-4 h-4 mr-2" />
                      {a.duration_minutes} Minutes
                    </div>
                    <div className="flex items-center text-sm text-gray-500">
                      <Settings className="w-4 h-4 mr-2" />
                      {a.blueprint_name}
                    </div>
                    <div className="flex items-center text-sm text-gray-500">
                      <FileText className="w-4 h-4 mr-2" />
                      {a.question_count} Questions
                    </div>
                    <div className="flex items-center text-sm text-gray-500">
                      <Users className="w-4 h-4 mr-2" />
                      {a.total_attempts} Attempts
                    </div>
                  </div>
                </CardContent>
                <div className="p-4 bg-gray-50/50 flex items-center justify-end space-x-2">
                  <Link href={`/dashboard/company/assessment/${a.id}`}>
                    <Button variant="ghost" size="sm">
                      <FileText className="w-4 h-4 mr-2" /> Questions
                    </Button>
                  </Link>
                  <Link href={`/dashboard/company/assessment/${a.id}/attempts`}>
                    <Button variant="ghost" size="sm">
                      <BarChart className="w-4 h-4 mr-2" /> Analytics
                    </Button>
                  </Link>
                  <Button variant="secondary" size="sm" onClick={() => handleEditAssessment(a)}>
                    Edit
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
        </>
        ) : activeTab === 'blueprints' ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {blueprints.length === 0 ? (
              <Card className="col-span-full py-20 border-dashed border-2 text-center space-y-4">
                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto text-gray-300">
                  <Layout className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold">No blueprints found</h3>
                <p className="text-gray-500 max-w-sm mx-auto">Blueprints are required to generate assessments. Create one to get started.</p>
                <Link href="/dashboard/company/assessment/blueprints/create">
                  <Button variant="primary">Create Blueprint</Button>
                </Link>
              </Card>
            ) : (
              blueprints.map((bp) => (
                <Card key={bp.id} className="hover:border-indigo-600 transition-all shadow-sm">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <CardTitle className="text-lg font-bold">{bp.name}</CardTitle>
                        <CardDescription className="text-indigo-600 font-semibold">{bp.role_name}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-0">
                    <p className="text-sm text-gray-500 line-clamp-2">{bp.description}</p>
                    <div className="flex items-center space-x-4 text-sm font-medium text-gray-700">
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-1.5 text-gray-400" />
                        {bp.total_duration_minutes} min
                      </div>
                    </div>
                  </CardContent>
                  <div className="p-4 bg-gray-50/50 flex items-center justify-end space-x-2">
                    <Button variant="ghost" size="sm" onClick={() => handleManageSections(bp)}>Manage Sections</Button>
                    <Button variant="secondary" size="sm" onClick={() => handleEditBlueprint(bp)}>Edit</Button>
                  </div>
                </Card>
              ))
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {questionBanks.length === 0 ? (
              <Card className="col-span-full py-20 border-dashed border-2 text-center space-y-4">
                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto text-gray-300">
                  <Plus className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold">No question banks found</h3>
                <p className="text-gray-500 max-w-sm mx-auto">Organize your questions into banks for easier blueprint management.</p>
                <Link href="/dashboard/company/assessment/question-banks/create">
                  <Button variant="primary">Create Question Bank</Button>
                </Link>
              </Card>
            ) : (
              questionBanks.map((bank) => (
                <Card key={bank.id} className="hover:border-indigo-600 transition-all shadow-sm">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <CardTitle className="text-lg font-bold">{bank.name}</CardTitle>
                        <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-none">
                          {bank.category}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-0">
                    <p className="text-sm text-gray-500 line-clamp-2">{bank.description}</p>
                    <div className="flex items-center space-x-4 text-sm font-medium text-gray-700">
                      <div className="flex items-center">
                        <FileText className="w-4 h-4 mr-1.5 text-gray-400" />
                        {bank.question_count} Questions
                      </div>
                    </div>
                  </CardContent>
                  <div className="p-4 bg-gray-50/50 flex items-center justify-end space-x-2">
                    <Link href={`/dashboard/company/assessment/question-banks/${bank.id}`}>
                      <Button variant="ghost" size="sm">View Questions</Button>
                    </Link>
                    <Button variant="secondary" size="sm" onClick={() => handleEditQuestionBank(bank)}>Edit</Button>
                  </div>
                </Card>
              ))
            )}
          </div>
        )}
      </div>

      {/* Edit Assessment Modal */}
      {isEditModalOpen && editingAssessment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <Card className="w-full max-w-lg shadow-2xl animate-in fade-in zoom-in duration-200">
            <CardHeader className="flex flex-row items-center justify-between border-b border-gray-100 pb-4">
              <div>
                <CardTitle className="text-xl font-bold">Edit Assessment</CardTitle>
                <CardDescription>Update assessment details and status.</CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setIsEditModalOpen(false)}>
                <X className="w-5 h-5" />
              </Button>
            </CardHeader>
            <form onSubmit={handleUpdateAssessment}>
              <CardContent className="space-y-4 pt-6">
                <Input
                  label="Assessment Title"
                  value={editingAssessment.title}
                  onChange={(e) => setEditingAssessment({ ...editingAssessment, title: e.target.value })}
                  required
                />
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Description</label>
                  <textarea
                    className="flex min-h-[100px] w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={editingAssessment.description}
                    onChange={(e) => setEditingAssessment({ ...editingAssessment, description: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Category"
                    value={editingAssessment.category || ''}
                    onChange={(e) => setEditingAssessment({ ...editingAssessment, category: e.target.value })}
                  />
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Status</label>
                    <select
                      className="flex h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={editingAssessment.is_active ? 'true' : 'false'}
                      onChange={(e) => setEditingAssessment({ ...editingAssessment, is_active: e.target.value === 'true' })}
                    >
                      <option value="true">Active</option>
                      <option value="false">Draft</option>
                    </select>
                  </div>
                </div>
              </CardContent>
              <div className="p-6 pt-0 flex justify-end space-x-3">
                <Button type="button" variant="outline" onClick={() => setIsEditModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={isSubmitting}>
                  Save Changes
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
}
