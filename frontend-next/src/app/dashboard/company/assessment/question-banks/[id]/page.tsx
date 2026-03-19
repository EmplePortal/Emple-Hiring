'use client';

import React, { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/services/api';
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  Edit, 
  Search, 
  Filter, 
  FileText, 
  Code2, 
  Brain, 
  Calculator,
  Loader2,
  AlertCircle,
  MoreVertical,
  CheckCircle2,
  XCircle,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { getErrorMessage } from '@/utils/error';

interface Question {
  id: string;
  question_text: string;
  section_type: string;
  difficulty: string;
  options?: Record<string, string>;
  correct_answer: any;
  explanation?: string;
  skills: string[];
  topics: string[];
  created_at: string;
}

interface QuestionBank {
  id: string;
  name: string;
  description?: string;
  category: string;
  subject?: string;
  difficulty_level?: string;
  tags: string[];
  question_count: number;
  is_public: boolean;
}

export default function QuestionBankDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();
  
  const [bank, setBank] = useState<QuestionBank | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);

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
    test_cases: [] as Array<{ input_data: string; expected_output: string; is_hidden: boolean }>
  });

  const addTestCase = () => {
    setFormData({
      ...formData,
      test_cases: [...formData.test_cases, { input_data: '', expected_output: '', is_hidden: false }]
    });
  };

  const removeTestCase = (index: number) => {
    setFormData({
      ...formData,
      test_cases: formData.test_cases.filter((_, i) => i !== index)
    });
  };

  const updateTestCase = (index: number, field: string, value: any) => {
    const updated = [...formData.test_cases];
    updated[index] = { ...updated[index], [field]: value };
    setFormData({ ...formData, test_cases: updated });
  };

  useEffect(() => {
    if (id) {
      fetchBankDetails();
      fetchQuestions();
    }
  }, [id, page, search]);

  const fetchBankDetails = async () => {
    try {
      const response = await api.get(`/assessment/question-banks/${id}`);
      setBank(response.data);
    } catch (err) {
      console.error('Failed to fetch bank details:', err);
      setError('Failed to load question bank details');
    }
  };

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/assessment/question-banks/${id}/questions`, {
        params: {
          page,
          per_page: 10,
          search: search || undefined
        }
      });
      setQuestions(response.data.questions || []);
      setTotalPages(Math.ceil(response.data.total / 10));
    } catch (err) {
      console.error('Failed to fetch questions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteQuestion = async (qId: string) => {
    if (!confirm('Are you sure you want to remove this question from the bank?')) return;
    
    try {
      await api.delete(`/assessment/question-banks/${id}/questions/${qId}`);
      fetchQuestions();
      fetchBankDetails();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      const payload = {
        ...formData,
        skills: formData.skills.split(',').map(s => s.trim()).filter(Boolean),
        topics: formData.topics.split(',').map(t => t.trim()).filter(Boolean),
      };

      if (formData.section_type === 'coding') {
        payload.options = undefined as any;
        if (!payload.correct_answer || !(payload.correct_answer as any).answer) {
             (payload as any).correct_answer = { type: "coding_check", solution: "" };
        }
      }

      if (editingQuestion) {
        // Assume update endpoint exists or use a generic one
        await api.put(`/assessment/questions/${editingQuestion.id}`, payload);
      } else {
        await api.post(`/assessment/question-banks/${id}/questions`, payload);
      }
      
      setIsModalOpen(false);
      fetchQuestions();
      fetchBankDetails();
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
        test_cases: []
      });
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (q: Question) => {
    setEditingQuestion(q);
    setFormData({
      question_text: q.question_text,
      section_type: q.section_type,
      difficulty: q.difficulty,
      options: (q.options as any) || { A: '', B: '', C: '', D: '' },
      correct_answer: q.correct_answer || { answer: 'A' },
      explanation: q.explanation || '',
      skills: q.skills.join(', '),
      topics: q.topics.join(', '),
      time_limit_seconds: (q as any).time_limit_seconds || 30,
      memory_limit_mb: (q as any).memory_limit_mb || 256,
      test_cases: (q as any).test_cases || [],
      code_templates: (q as any).code_templates || { 
        python: 'def solution():\n    # Write your code here\n    pass',
        javascript: 'function solution() {\n    // Write your code here\n}',
        java: 'public class Solution {\n    public static void main(String[] args) {\n        // Write your code here\n    }\n}',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your code here\n    return 0;\n}'
      }
    });
    setIsModalOpen(true);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'coding': return <Code2 className="w-4 h-4" />;
      case 'aptitude': return <Brain className="w-4 h-4" />;
      case 'quantitative': return <Calculator className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  if (error) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
          <AlertCircle className="w-16 h-16 text-rose-500" />
          <h2 className="text-2xl font-bold">{error}</h2>
          <Button onClick={() => router.back()}>Go Back</Button>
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
              <ArrowLeft className="w-4 h-4 mr-2" /> Back to Banks
            </Button>
            <div className="flex items-center space-x-3">
              <h1 className="text-3xl font-black text-gray-900 tracking-tight">{bank?.name}</h1>
              <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 font-bold border-none">
                {bank?.category}
              </Badge>
            </div>
            <p className="text-gray-500 font-medium">{bank?.description || 'No description provided.'}</p>
          </div>
          <div className="flex items-center space-x-3">
            <Button variant="outline" onClick={() => router.push('/dashboard/company/assessment/upload')}>
              Bulk Upload
            </Button>
            <Button variant="primary" onClick={() => {
              setEditingQuestion(null);
              setIsModalOpen(true);
            }}>
              <Plus className="w-4 h-4 mr-2" /> Add Question
            </Button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search questions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            />
          </div>
          <div className="flex items-center space-x-2 text-sm text-gray-500 font-bold uppercase tracking-widest">
            <span>{bank?.question_count || 0} Questions Total</span>
          </div>
        </div>

        <Card className="border-none shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 text-xs font-black text-gray-400 uppercase tracking-widest">Question</th>
                  <th className="px-6 py-4 text-xs font-black text-gray-400 uppercase tracking-widest">Type</th>
                  <th className="px-6 py-4 text-xs font-black text-gray-400 uppercase tracking-widest">Difficulty</th>
                  <th className="px-6 py-4 text-xs font-black text-gray-400 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center">
                      <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
                    </td>
                  </tr>
                ) : questions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-gray-500 font-medium">
                      No questions found in this bank.
                    </td>
                  </tr>
                ) : (
                  questions.map((q) => (
                    <tr key={q.id} className="hover:bg-gray-50/50 transition-colors group">
                      <td className="px-6 py-4">
                        <p className="text-sm font-bold text-gray-900 line-clamp-2 max-w-md">{q.question_text}</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {q.skills.slice(0, 3).map(s => (
                            <span key={s} className="text-[10px] px-1.5 py-0.5 rounded-md bg-gray-100 text-gray-500 font-bold uppercase">{s}</span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center text-xs font-bold text-indigo-600">
                          {getTypeIcon(q.section_type)}
                          <span className="ml-2 uppercase tracking-wide">{q.section_type.replace('_', ' ')}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="outline" className={`
                          ${q.difficulty === 'easy' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 
                            q.difficulty === 'medium' ? 'bg-amber-50 text-amber-700 border-amber-100' : 
                            'bg-rose-50 text-rose-700 border-rose-100'}
                          font-bold uppercase text-[10px] tracking-widest
                        `}>
                          {q.difficulty}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-indigo-600" onClick={() => openEditModal(q)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-rose-600" onClick={() => handleDeleteQuestion(q.id)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          
          {totalPages > 1 && (
            <div className="p-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                <ChevronLeft className="w-4 h-4 mr-2" /> Previous
              </Button>
              <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                Page {page} of {totalPages}
              </span>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Next <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          )}
        </Card>

        {/* Manual Question Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl relative flex flex-col max-h-[90vh] overflow-hidden">
              <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-white shrink-0">
                <div>
                  <h2 className="text-2xl font-black text-gray-900 tracking-tight">
                    {editingQuestion ? 'Edit Question' : 'Add New Question'}
                  </h2>
                  <p className="text-gray-500 font-medium">Manually create a question for your bank.</p>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 rounded-xl hover:bg-gray-100 transition-colors"
                >
                  <XCircle className="w-6 h-6 text-gray-400" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                <form id="bank-question-form" onSubmit={handleSubmit} className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-700 uppercase tracking-widest">Question Text</label>
                        <textarea
                          className="w-full min-h-[120px] p-4 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-sm font-medium"
                          placeholder="Type your question here..."
                          value={formData.question_text}
                          onChange={(e) => setFormData({ ...formData, question_text: e.target.value })}
                          required
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-gray-700 uppercase tracking-widest">Type</label>
                          <select
                            className="w-full p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-bold"
                            value={formData.section_type}
                            onChange={(e) => setFormData({ ...formData, section_type: e.target.value })}
                          >
                            <option value="technical_mcq">Technical MCQ</option>
                            <option value="aptitude">Aptitude</option>
                            <option value="quantitative">Quantitative</option>
                            <option value="coding">Coding</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-gray-700 uppercase tracking-widest">Difficulty</label>
                          <select
                            className="w-full p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-bold"
                            value={formData.difficulty}
                            onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                          >
                            <option value="easy">Easy</option>
                            <option value="medium">Medium</option>
                            <option value="hard">Hard</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-700 uppercase tracking-widest">Skills & Topics</label>
                        <div className="space-y-3">
                          <Input 
                            placeholder="Skills (comma separated, e.g. Python, SQL)" 
                            value={formData.skills}
                            onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                          />
                          <Input 
                            placeholder="Topics (comma separated, e.g. Loops, Arrays)" 
                            value={formData.topics}
                            onChange={(e) => setFormData({ ...formData, topics: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      {formData.section_type !== 'coding' ? (
                        <div className="space-y-4">
                          <label className="text-sm font-bold text-gray-700 uppercase tracking-widest">Options & Correct Answer</label>
                          {['A', 'B', 'C', 'D'].map((opt) => (
                            <div key={opt} className="flex items-center space-x-3">
                              <button
                                type="button"
                                onClick={() => setFormData({ ...formData, correct_answer: { answer: opt } })}
                                className={`w-10 h-10 rounded-xl flex items-center justify-center font-black transition-all ${
                                  formData.correct_answer.answer === opt 
                                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' 
                                    : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                                }`}
                              >
                                {opt}
                              </button>
                              <Input
                                placeholder={`Option ${opt}`}
                                value={(formData.options as any)[opt]}
                                onChange={(e) => setFormData({ 
                                  ...formData, 
                                  options: { ...formData.options, [opt]: e.target.value } 
                                })}
                                required={formData.section_type !== 'coding'}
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
                              <Button type="button" variant="outline" size="sm" onClick={addTestCase}>
                                <Plus className="w-4 h-4 mr-2" /> Add Case
                              </Button>
                            </div>
                            
                            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                              {formData.test_cases.length === 0 ? (
                                <div className="p-8 border-2 border-dashed border-gray-100 rounded-2xl text-center">
                                  <p className="text-sm text-gray-400 font-medium italic">No test cases added yet. Click "Add Case" above.</p>
                                </div>
                              ) : (
                                formData.test_cases.map((tc, index) => (
                                  <div key={index} className="p-5 rounded-2xl border-2 border-gray-100 bg-gray-50/50 space-y-4 relative group hover:border-indigo-100 transition-all">
                                    <button 
                                      type="button"
                                      onClick={() => removeTestCase(index)}
                                      className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-rose-500 hover:bg-rose-50 transition-all opacity-0 group-hover:opacity-100"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                    <div className="space-y-3">
                                      <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Input Data</label>
                                        <textarea
                                          placeholder="Standard input for the code..."
                                          className="w-full h-20 p-3 rounded-xl border border-gray-200 bg-white text-xs font-mono outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                                          value={tc.input_data}
                                          onChange={(e) => updateTestCase(index, 'input_data', e.target.value)}
                                        />
                                      </div>
                                      <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Expected Output</label>
                                        <textarea
                                          placeholder="The output the code should produce..."
                                          className="w-full h-20 p-3 rounded-xl border border-gray-200 bg-white text-xs font-mono outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                                          value={tc.expected_output}
                                          onChange={(e) => updateTestCase(index, 'expected_output', e.target.value)}
                                        />
                                      </div>
                                    </div>
                                    <label className="flex items-center space-x-2 cursor-pointer select-none">
                                      <div className="relative flex items-center">
                                        <input
                                          type="checkbox"
                                          className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                          checked={tc.is_hidden}
                                          onChange={(e) => updateTestCase(index, 'is_hidden', e.target.checked)}
                                        />
                                      </div>
                                      <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Hidden Test Case</span>
                                    </label>
                                  </div>
                                ))
                              )}
                            </div>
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
                      )}

                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-700 uppercase tracking-widest text-indigo-600 flex items-center">
                          <Brain className="w-4 h-4 mr-2" /> Explanation (Optional)
                        </label>
                        <textarea
                          className="w-full min-h-[80px] p-4 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-sm font-medium"
                          placeholder="Provide reasoning or hints for the correct answer..."
                          value={formData.explanation}
                          onChange={(e) => setFormData({ ...formData, explanation: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                </form>
              </div>

              <div className="p-8 bg-gray-50 border-t border-gray-100 flex items-center justify-end space-x-4 shrink-0">
                <Button variant="ghost" type="button" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                <Button form="bank-question-form" variant="primary" type="submit" loading={submitting}>
                  {editingQuestion ? 'Update Question' : 'Save Question'} <CheckCircle2 className="ml-2 w-5 h-5" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
