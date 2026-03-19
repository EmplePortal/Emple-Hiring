'use client';

import React, { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { api } from '@/services/api';
import { 
  ArrowLeft, 
  Plus, 
  Search, 
  FileText, 
  Loader2,
  AlertCircle,
  Layers,
  Settings,
  Trash2,
  Edit,
  XCircle,
  Code2,
  Brain,
  Calculator,
  Save,
  CheckCircle2,
  Download,
  FileSpreadsheet
} from 'lucide-react';
import Link from 'next/link';
import { getErrorMessage } from '@/utils/error';

interface Question {
  id: string;
  question_text: string;
  section_type: string;
  difficulty: string;
  options?: Record<string, string>;
  correct_answer: any;
  skills: string[];
  topics: string[];
  question_order?: number;
  marks?: number;
  negative_marks?: number;
}

interface QuestionBank {
  id: string;
  name: string;
  category: string;
}

interface Assessment {
  id: string;
  title: string;
  description?: string;
  blueprint_name: string;
  banks: QuestionBank[];
  category?: string;
  subject?: string;
  exam_type?: string;
  organization?: string;
  total_marks?: number;
  passing_marks?: number;
  negative_marking?: boolean;
  negative_marking_ratio?: number;
  shuffle_questions?: boolean;
  shuffle_options?: boolean;
  show_result_immediately?: boolean;
  allow_review?: boolean;
  requires_approval?: boolean;
  tags?: string[];
}

export default function AssessmentQuestionsPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();
  
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);

  // Bank selection states
  const [allBanks, setAllBanks] = useState<QuestionBank[]>([]);
  const [selectedBankId, setSelectedBankId] = useState<string>('');
  const [bankQuestions, setBankQuestions] = useState<Question[]>([]);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<Set<string>>(new Set());
  const [loadingBankQuestions, setLoadingBankQuestions] = useState(false);

  const [formData, setFormData] = useState({
    question_text: '',
    section_type: 'technical_mcq',
    difficulty: 'medium',
    options: { A: '', B: '', C: '', D: '' },
    correct_answer: { answer: 'A' },
    code_templates: { 
      python: 'def solution():\n    # Write your code here\n    pass',
      javascript: 'function solution() {\n    // Write your code here\n}',
      java: 'public class Solution {\n    public static void main(String[] args) {\n        // Write your code here\n    }\n}',
      cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your code here\n    return 0;\n}'
    },
    explanation: '',
    skills: '',
    topics: '',
    time_limit_seconds: 30,
    memory_limit_mb: 256,
    test_cases: [] as Array<{ input_data: string; expected_output: string; is_hidden: boolean }>,
    marks: 1.0,
    negative_marks: 0.0,
    question_order: 0
  });

  const fetchData = async () => {
    try {
      const [aRes, qRes] = await Promise.all([
        api.get(`/assessment/${id}`),
        api.get(`/assessment/${id}/questions`)
      ]);
      setAssessment(aRes.data);
      setQuestions(qRes.data);
    } catch (err) {
      console.error('Failed to fetch assessment questions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchBanks = async () => {
    try {
      const response = await api.get('/assessment/question-banks/');
      setAllBanks(response.data.banks || []);
    } catch (err) {
      console.error('Failed to fetch question banks:', err);
    }
  };

  const fetchBankQuestions = async (bankId: string) => {
    if (!bankId) return;
    setLoadingBankQuestions(true);
    try {
      const response = await api.get(`/assessment/question-banks/${bankId}/questions`);
      setBankQuestions(response.data.questions || []);
    } catch (err) {
      console.error('Failed to fetch bank questions:', err);
    } finally {
      setLoadingBankQuestions(false);
    }
  };

  const handleBankSelect = (bankId: string) => {
    setSelectedBankId(bankId);
    fetchBankQuestions(bankId);
  };

  const toggleQuestionSelection = (qId: string) => {
    const next = new Set(selectedQuestionIds);
    if (next.has(qId)) {
      next.delete(qId);
    } else {
      next.add(qId);
    }
    setSelectedQuestionIds(next);
  };

  const handleAddFromBank = async () => {
    if (selectedQuestionIds.size === 0) return;
    setSubmitting(true);
    try {
      const promises = Array.from(selectedQuestionIds).map(qId => {
        return api.post(`/assessment/${id}/direct-questions`, {
          question_id: qId,
          marks: 1.0,
          negative_marks: 0.0,
          question_order: 0
        });
      });
      
      await Promise.all(promises);
      setIsBankModalOpen(false);
      setSelectedQuestionIds(new Set());
      fetchData();
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteQuestion = async (qId: string) => {
    if (!confirm('Are you sure you want to remove this question from the assessment?')) return;
    try {
      await api.delete(`/assessment/${id}/direct-questions/${qId}`);
      fetchData();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      const question_data = {
        ...formData,
        skills: formData.skills.split(',').map(s => s.trim()).filter(Boolean),
        topics: formData.topics.split(',').map(t => t.trim()).filter(Boolean),
      };

      if (formData.section_type === 'coding') {
        (question_data as any).options = undefined;
        if (!question_data.correct_answer || !(question_data.correct_answer as any).answer) {
             (question_data as any).correct_answer = { type: "coding_check", solution: "" };
        }
      }

      const payload = {
        question_data: question_data,
        marks: formData.marks,
        negative_marks: formData.negative_marks,
        question_order: formData.question_order
      };

      await api.post(`/assessment/${id}/direct-questions`, payload);
      
      setIsModalOpen(false);
      fetchData();
      // Reset form
      setFormData({
        question_text: '',
        section_type: 'technical_mcq',
        difficulty: 'medium',
        options: { A: '', B: '', C: '', D: '' },
        correct_answer: { answer: 'A' },
        code_templates: { 
          python: 'def solution():\n    # Write your code here\n    pass',
          javascript: 'function solution() {\n    // Write your code here\n}',
          java: 'public class Solution {\n    public static void main(String[] args) {\n        // Write your code here\n    }\n}',
          cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your code here\n    return 0;\n}'
        },
        explanation: '',
        skills: '',
        topics: '',
        time_limit_seconds: 30,
        memory_limit_mb: 256,
        test_cases: [],
        marks: 1.0,
        negative_marks: 0.0,
        question_order: 0
      });
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportResults = async (format: 'csv' | 'xlsx' | 'json' | 'docx') => {
    try {
      const response = await api.get(`/assessment/${id}/results/export`, {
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
      alert('Failed to export results');
    }
  };

  const filteredQuestions = questions.filter(q => 
    q.question_text.toLowerCase().includes(search.toLowerCase()) ||
    q.skills.some(s => s.toLowerCase().includes(search.toLowerCase())) ||
    q.topics.some(t => t.toLowerCase().includes(search.toLowerCase()))
  );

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
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <Button variant="ghost" size="sm" onClick={() => router.back()} className="-ml-2">
              <ArrowLeft className="w-4 h-4 mr-2" /> Back to Assessments
            </Button>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">Assessment Questions</h1>
            <p className="text-gray-500 font-medium">
              Managing questions for <span className="text-indigo-600 font-bold">{assessment?.title}</span>
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <Button variant="outline" onClick={() => {
              fetchBanks();
              setIsBankModalOpen(true);
            }}>
              <Layers className="w-4 h-4 mr-2" /> Add from Question Bank
            </Button>
            <Button variant="primary" onClick={() => setIsModalOpen(true)}>
              <Plus className="w-4 h-4 mr-2" /> Add Question Directly
            </Button>
          </div>
        </div>

        {/* Assessment Overview & Settings Card */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Card className="lg:col-span-2 border-none shadow-sm bg-white overflow-hidden">
            <CardHeader className="border-b border-gray-50">
              <CardTitle className="text-lg font-bold flex items-center">
                <FileText className="w-5 h-5 mr-2 text-indigo-600" />
                Assessment Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 grid grid-cols-2 md:grid-cols-3 gap-6">
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Blueprint</p>
                <p className="font-bold text-gray-900">{assessment?.blueprint_name}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Category</p>
                <p className="font-bold text-gray-900">{assessment?.category || 'N/A'}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Subject</p>
                <p className="font-bold text-gray-900">{assessment?.subject || 'N/A'}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Total Marks</p>
                <p className="font-bold text-gray-900">{assessment?.total_marks || 0}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Passing Marks</p>
                <p className="font-bold text-gray-900">{assessment?.passing_marks || 0}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Negative Marking</p>
                <p className="font-bold text-gray-900">{assessment?.negative_marking ? `Yes (${assessment.negative_marking_ratio})` : 'No'}</p>
              </div>
            </CardContent>
            <div className="p-6 pt-0 flex flex-wrap gap-3 border-t border-gray-50 bg-gray-50/30">
              <Button variant="secondary" size="sm" onClick={() => handleExportResults('csv')}>
                <Download className="w-4 h-4 mr-2" /> CSV
              </Button>
              <Button variant="secondary" size="sm" onClick={() => handleExportResults('xlsx')}>
                <FileSpreadsheet className="w-4 h-4 mr-2" /> Excel
              </Button>
              <Button variant="secondary" size="sm" onClick={() => handleExportResults('json')}>
                <FileText className="w-4 h-4 mr-2" /> JSON
              </Button>
              <Button variant="secondary" size="sm" onClick={() => handleExportResults('docx')}>
                <FileText className="w-4 h-4 mr-2" /> Word
              </Button>
            </div>
          </Card>

          <Card className="border-none shadow-sm bg-indigo-50/50">
            <CardHeader className="border-b border-indigo-100/50">
              <CardTitle className="text-lg font-bold flex items-center text-indigo-900">
                <Settings className="w-5 h-5 mr-2 text-indigo-600" />
                Config & Tags
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="flex flex-wrap gap-2">
                {assessment?.tags && assessment.tags.length > 0 ? (
                  assessment.tags.map(tag => (
                    <Badge key={tag} variant="secondary" className="bg-white text-indigo-600 border-none font-bold">
                      {tag}
                    </Badge>
                  ))
                ) : (
                  <p className="text-sm text-gray-400 italic">No tags assigned</p>
                )}
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500 font-medium">Shuffle Questions</span>
                  <span className={`font-bold ${assessment?.shuffle_questions ? 'text-emerald-600' : 'text-gray-400'}`}>
                    {assessment?.shuffle_questions ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500 font-medium">Shuffle Options</span>
                  <span className={`font-bold ${assessment?.shuffle_options ? 'text-emerald-600' : 'text-gray-400'}`}>
                    {assessment?.shuffle_options ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500 font-medium">Allow Review</span>
                  <span className={`font-bold ${assessment?.allow_review ? 'text-emerald-600' : 'text-gray-400'}`}>
                    {assessment?.allow_review ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Linked Banks Section */}
        {assessment?.banks && assessment.banks.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
              <Layers className="w-5 h-5 mr-2 text-indigo-600" />
              Linked Question Banks (via Blueprint)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {assessment.banks.map(bank => (
                <Card key={bank.id} className="border-gray-50 bg-gray-50/50 hover:bg-white hover:border-indigo-100 transition-all group">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">{bank.name}</p>
                      <p className="text-xs text-gray-500 uppercase font-black tracking-widest">{bank.category}</p>
                    </div>
                    <Link href={`/dashboard/company/assessment/question-banks/${bank.id}`}>
                      <Button variant="secondary" size="sm" className="h-8 text-xs font-bold">
                        Manage Bank
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search questions, skills, topics..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            />
          </div>
          <div className="flex items-center space-x-2 text-sm text-gray-500 font-bold uppercase tracking-widest">
            <span>{filteredQuestions.length} Questions Found</span>
          </div>
        </div>

        {questions.length === 0 ? (
          <Card className="py-20 border-dashed border-2 text-center space-y-4">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto text-gray-300">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold">No questions found for this assessment</h3>
            <p className="text-gray-500 max-w-sm mx-auto">
              Add questions directly using the button above or manage your linked question banks.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {filteredQuestions.map((q) => (
              <Card key={q.id} className="hover:border-indigo-600 transition-all shadow-sm group">
                <CardContent className="pt-6 space-y-4">
                  <div className="flex justify-between items-start gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 border-none uppercase text-[10px] font-bold">
                          {q.section_type.replace('_', ' ')}
                        </Badge>
                        <Badge variant="outline" className={`text-[10px] font-bold uppercase ${
                          q.difficulty === 'easy' ? 'text-emerald-600' : 
                          q.difficulty === 'hard' ? 'text-rose-600' : 'text-amber-600'
                        }`}>
                          {q.difficulty}
                        </Badge>
                        {q.marks !== undefined && (
                          <Badge variant="outline" className="text-indigo-600 border-indigo-100 font-black text-[10px] uppercase tracking-widest">
                             {q.marks} Marks
                          </Badge>
                        )}
                      </div>
                      <p className="text-lg font-medium text-gray-900">{q.question_text}</p>
                    </div>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="text-rose-500 hover:bg-rose-50" onClick={() => handleDeleteQuestion(q.id)}>
                        <Trash2 className="w-5 h-5" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {q.skills.map(s => (
                      <span key={s} className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 text-xs font-medium">
                        {s}
                      </span>
                    ))}
                  </div>

                  {q.options && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                      {Object.entries(q.options).map(([key, value]) => (
                        <div key={key} className={`p-3 rounded-lg border text-sm ${
                          q.correct_answer?.answer === key ? 'border-emerald-200 bg-emerald-50 text-emerald-900 font-bold' : 'border-gray-100 bg-gray-50 text-gray-700'
                        }`}>
                          <span className="font-black mr-2">{key}:</span> {value}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Manual Question Modal (Direct to Assessment) */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl relative flex flex-col max-h-[90vh] overflow-hidden">
              <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-white shrink-0">
                <div>
                  <h2 className="text-2xl font-black text-gray-900 tracking-tight">Add Question to Assessment</h2>
                  <p className="text-gray-500">Create a new question and assign it directly to this test.</p>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 rounded-xl hover:bg-gray-100 transition-colors"
                >
                  <XCircle className="w-6 h-6 text-gray-400" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                <form id="direct-question-form" onSubmit={handleSubmit} className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div className="space-y-1.5">
                        <label className="text-sm font-bold text-gray-700 uppercase tracking-widest">Question Type</label>
                        <select 
                          className="w-full h-12 px-4 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none appearance-none bg-white font-medium"
                          value={formData.section_type}
                          onChange={(e) => setFormData({ ...formData, section_type: e.target.value })}
                        >
                          <option value="technical_mcq">Technical MCQ</option>
                          <option value="aptitude">Aptitude</option>
                          <option value="quantitative">Quantitative</option>
                          <option value="coding">Coding</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-sm font-bold text-gray-700 uppercase tracking-widest">Difficulty</label>
                        <select 
                          className="w-full h-12 px-4 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none appearance-none bg-white font-medium"
                          value={formData.difficulty}
                          onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                        >
                          <option value="easy">Easy</option>
                          <option value="medium">Medium</option>
                          <option value="hard">Hard</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <Input
                          label="Marks"
                          type="number"
                          value={formData.marks}
                          onChange={(e) => setFormData({ ...formData, marks: parseFloat(e.target.value) })}
                          required
                        />
                        <Input
                          label="Negative Marks"
                          type="number"
                          value={formData.negative_marks}
                          onChange={(e) => setFormData({ ...formData, negative_marks: parseFloat(e.target.value) })}
                          required
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-sm font-bold text-gray-700 uppercase tracking-widest">Question Text</label>
                        <textarea 
                          className="w-full min-h-[150px] p-4 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                          placeholder="Enter your question here..."
                          value={formData.question_text}
                          onChange={(e) => setFormData({ ...formData, question_text: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-6">
                      {formData.section_type !== 'coding' ? (
                        <div className="space-y-4">
                          <label className="text-sm font-bold text-gray-700 uppercase tracking-widest">Options & Correct Answer</label>
                          {['A', 'B', 'C', 'D'].map((opt) => (
                            <div key={opt} className="flex items-center space-x-3 group">
                              <button
                                type="button"
                                onClick={() => setFormData({ ...formData, correct_answer: { answer: opt } })}
                                className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all font-bold ${
                                  formData.correct_answer.answer === opt 
                                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100' 
                                  : 'border-gray-200 text-gray-400 group-hover:border-indigo-200'
                                }`}
                              >
                                {opt}
                              </button>
                              <input 
                                className="flex-1 h-12 px-4 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none font-medium transition-all"
                                placeholder={`Option ${opt}`}
                                value={formData.options[opt as keyof typeof formData.options]}
                                onChange={(e) => setFormData({
                                  ...formData,
                                  options: { ...formData.options, [opt]: e.target.value }
                                })}
                                required
                              />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="space-y-6">
                          <div className="grid grid-cols-2 gap-4">
                            <Input
                              label="Time Limit (s)"
                              type="number"
                              value={formData.time_limit_seconds}
                              onChange={(e) => setFormData({ ...formData, time_limit_seconds: parseInt(e.target.value) })}
                            />
                            <Input
                              label="Memory (MB)"
                              type="number"
                              value={formData.memory_limit_mb}
                              onChange={(e) => setFormData({ ...formData, memory_limit_mb: parseInt(e.target.value) })}
                            />
                          </div>

                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                            <label className="text-sm font-bold text-indigo-600 uppercase tracking-widest flex items-center">
                              <Code2 className="w-4 h-4 mr-2" /> Test Cases
                            </label>
                            <Button type="button" variant="outline" size="sm" onClick={() => setFormData({
                              ...formData,
                              test_cases: [...formData.test_cases, { input_data: '', expected_output: '', is_hidden: false }]
                            })}>
                              <Plus className="w-4 h-4 mr-2" /> Add Case
                            </Button>
                          </div>
                          <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                            {formData.test_cases.length === 0 ? (
                              <div className="p-8 border-2 border-dashed border-gray-100 rounded-2xl text-center">
                                <p className="text-sm text-gray-400 font-medium italic">No test cases added yet. Click "Add Case" above.</p>
                              </div>
                            ) : (
                              formData.test_cases.map((tc, idx) => (
                                <div key={idx} className="p-5 rounded-2xl border-2 border-gray-100 bg-gray-50/50 space-y-4 relative group hover:border-indigo-100 transition-all">
                                  <button 
                                    type="button"
                                    onClick={() => setFormData({
                                      ...formData,
                                      test_cases: formData.test_cases.filter((_, i) => i !== idx)
                                    })}
                                    className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-rose-500 hover:bg-rose-50 transition-all opacity-0 group-hover:opacity-100"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                  
                                  <div className="space-y-3">
                                    <div className="space-y-1.5">
                                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Input Data</label>
                                      <textarea 
                                        className="w-full h-20 p-3 rounded-xl border border-gray-200 bg-white text-xs font-mono outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                                        placeholder="Standard input for the code..."
                                        value={tc.input_data}
                                        onChange={(e) => {
                                          const newTC = [...formData.test_cases];
                                          newTC[idx].input_data = e.target.value;
                                          setFormData({ ...formData, test_cases: newTC });
                                        }}
                                      />
                                    </div>
                                    <div className="space-y-1.5">
                                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Expected Output</label>
                                      <textarea 
                                        className="w-full h-20 p-3 rounded-xl border border-gray-200 bg-white text-xs font-mono outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                                        placeholder="The output the code should produce..."
                                        value={tc.expected_output}
                                        onChange={(e) => {
                                          const newTC = [...formData.test_cases];
                                          newTC[idx].expected_output = e.target.value;
                                          setFormData({ ...formData, test_cases: newTC });
                                        }}
                                      />
                                    </div>
                                  </div>
                                  
                                  <label className="flex items-center space-x-2 cursor-pointer select-none">
                                    <div className="relative flex items-center">
                                      <input 
                                        type="checkbox" 
                                        className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                        checked={tc.is_hidden}
                                        onChange={(e) => {
                                          const newTC = [...formData.test_cases];
                                          newTC[idx].is_hidden = e.target.checked;
                                          setFormData({ ...formData, test_cases: newTC });
                                        }}
                                      />
                                    </div>
                                    <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Hidden Test Case</span>
                                  </label>
                                </div>
                              ))
                            )}
                          </div>
                          
                          <div className="space-y-4 pt-4 border-t border-gray-100">
                            <label className="text-sm font-bold text-gray-700 uppercase tracking-widest">Code Templates</label>
                            <div className="space-y-4">
                              {['python', 'javascript', 'java', 'cpp'].map(lang => (
                                <div key={lang} className="space-y-1.5">
                                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">{lang}</label>
                                  <textarea 
                                    className="w-full h-32 p-3 rounded-xl border border-gray-200 bg-gray-900 text-indigo-300 font-mono text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                                    value={formData.code_templates[lang as keyof typeof formData.code_templates]}
                                    onChange={(e) => setFormData({
                                      ...formData,
                                      code_templates: { ...formData.code_templates, [lang]: e.target.value }
                                    })}
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                          </div>
                        </div>
                      )}

                      <Input
                        label="Skills (comma separated)"
                        placeholder="e.g., Python, SQL, Algorithms"
                        value={formData.skills}
                        onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                      />
                      <Input
                        label="Topics (comma separated)"
                        placeholder="e.g., Basics, Advanced, Data Structures"
                        value={formData.topics}
                        onChange={(e) => setFormData({ ...formData, topics: e.target.value })}
                      />

                      <div className="space-y-1.5">
                        <label className="text-sm font-bold text-gray-700 uppercase tracking-widest text-indigo-600 flex items-center">
                          <Brain className="w-4 h-4 mr-2" /> Explanation (Optional)
                        </label>
                        <textarea 
                          className="w-full min-h-[100px] p-4 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none font-medium text-sm"
                          placeholder="Provide reasoning or hints for the correct answer..."
                          value={formData.explanation}
                          onChange={(e) => setFormData({ ...formData, explanation: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                </form>
              </div>

              <div className="p-8 border-t border-gray-100 flex justify-end space-x-4 bg-gray-50/50 shrink-0">
                <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  form="direct-question-form"
                  type="submit" 
                  variant="primary" 
                  className="h-12 px-8 font-bold shadow-lg shadow-indigo-100"
                  loading={submitting}
                >
                  <Save className="w-5 h-5 mr-2" /> Add to Assessment
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Add from Bank Modal */}
        {isBankModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
            <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl relative my-8 flex flex-col max-h-[90vh]">
              <div className="p-8 border-b border-gray-100 flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-black text-gray-900 tracking-tight">Add from Question Bank</h2>
                  <p className="text-gray-500">Browse your question pools and select questions to add.</p>
                </div>
                <button 
                  onClick={() => setIsBankModalOpen(false)}
                  className="p-2 rounded-xl hover:bg-gray-100 transition-colors"
                >
                  <XCircle className="w-6 h-6 text-gray-400" />
                </button>
              </div>

              <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
                {/* Banks List Sidebar */}
                <div className="w-full md:w-64 border-r border-gray-100 overflow-y-auto p-4 space-y-2">
                  <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest px-2 mb-4">Your Banks</h3>
                  {allBanks.length === 0 ? (
                    <p className="text-sm text-gray-400 italic px-2">No banks found</p>
                  ) : (
                    allBanks.map(bank => (
                      <button
                        key={bank.id}
                        onClick={() => handleBankSelect(bank.id)}
                        className={`w-full text-left px-4 py-3 rounded-xl transition-all ${
                          selectedBankId === bank.id 
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100 font-bold' 
                          : 'hover:bg-gray-50 text-gray-700 font-medium'
                        }`}
                      >
                        {bank.name}
                        <p className={`text-[10px] uppercase tracking-tighter ${
                          selectedBankId === bank.id ? 'text-indigo-100' : 'text-gray-400'
                        }`}>
                          {bank.category}
                        </p>
                      </button>
                    ))
                  )}
                </div>

                {/* Questions Area */}
                <div className="flex-1 flex flex-col overflow-hidden">
                  {!selectedBankId ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-400 space-y-4">
                      <Layers className="w-12 h-12 opacity-20" />
                      <p className="font-medium">Select a question bank to view questions</p>
                    </div>
                  ) : loadingBankQuestions ? (
                    <div className="flex-1 flex items-center justify-center">
                      <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                    </div>
                  ) : (
                    <div className="flex-1 overflow-y-auto p-6 space-y-4">
                      {bankQuestions.length === 0 ? (
                        <div className="text-center py-12 text-gray-400">
                          <p>No questions found in this bank</p>
                        </div>
                      ) : (
                        bankQuestions.map(q => {
                          const isSelected = selectedQuestionIds.has(q.id);
                          return (
                            <div 
                              key={q.id}
                              onClick={() => toggleQuestionSelection(q.id)}
                              className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                                isSelected 
                                ? 'border-indigo-600 bg-indigo-50/30 shadow-sm' 
                                : 'border-gray-50 hover:border-indigo-200 bg-white'
                              }`}
                            >
                              <div className="flex items-start gap-4">
                                <div className={`w-6 h-6 rounded-md border-2 flex items-center justify-center mt-1 transition-all ${
                                  isSelected ? 'bg-indigo-600 border-indigo-600' : 'border-gray-200'
                                }`}>
                                  {isSelected && <CheckCircle2 className="w-4 h-4 text-white" />}
                                </div>
                                <div className="space-y-1">
                                  <div className="flex items-center space-x-2">
                                    <Badge variant="secondary" className="bg-gray-100 text-gray-600 border-none text-[10px] font-bold uppercase tracking-widest">
                                      {q.section_type.replace('_', ' ')}
                                    </Badge>
                                    <Badge variant="outline" className="text-[10px] font-bold uppercase">
                                      {q.difficulty}
                                    </Badge>
                                  </div>
                                  <p className="text-sm font-medium text-gray-900">{q.question_text}</p>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-8 border-t border-gray-100 flex justify-between items-center bg-gray-50/50 rounded-b-3xl">
                <p className="text-sm font-bold text-gray-500 uppercase tracking-widest">
                  {selectedQuestionIds.size} Questions Selected
                </p>
                <div className="flex space-x-3">
                  <Button variant="ghost" onClick={() => setIsBankModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button 
                    variant="primary" 
                    onClick={handleAddFromBank}
                    disabled={selectedQuestionIds.size === 0}
                    loading={submitting}
                  >
                    <Plus className="w-4 h-4 mr-2" /> Add to Assessment
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
