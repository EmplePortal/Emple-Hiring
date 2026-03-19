'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { api } from '@/services/api';
import { 
  ArrowLeft, 
  Save, 
  Plus, 
  AlertCircle,
  CheckCircle2,
  Tags,
  Globe,
  Lock
} from 'lucide-react';
import { getErrorMessage } from '@/utils/error';

export default function CreateQuestionBankPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    subject: '',
    difficulty_level: 'mixed',
    is_public: false,
    tags: [] as string[],
  });

  const [tagInput, setTagInput] = useState('');

  const addTag = () => {
    if (tagInput && !formData.tags.includes(tagInput)) {
      setFormData({ ...formData, tags: [...formData.tags, tagInput] });
      setTagInput('');
    }
  };

  const removeTag = (tag: string) => {
    setFormData({ ...formData, tags: formData.tags.filter(t => t !== tag) });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      await api.post('/assessment/question-banks/', formData);
      setSuccess(true);
      setTimeout(() => router.push('/dashboard/company/assessment'), 2000);
    } catch (err: any) {
      setError(getErrorMessage(err) || 'Failed to create question bank');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-8 pb-20">
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => router.back()} className="group">
            <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
            Back to Assessments
          </Button>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">Create Question Bank</h1>
        </div>

        {success ? (
          <Card className="border-emerald-200 bg-emerald-50">
            <CardContent className="py-12 text-center space-y-4">
              <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto" />
              <h2 className="text-2xl font-bold text-emerald-900">Question Bank Created!</h2>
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
                    <CardTitle>Bank Details</CardTitle>
                    <CardDescription>Organize your questions into meaningful pools.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6 pt-4">
                    <Input
                      label="Bank Name"
                      placeholder="e.g., Core Python Basics"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                    <div className="grid grid-cols-2 gap-6">
                      <Input
                        label="Category"
                        placeholder="e.g., Programming"
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        required
                      />
                      <Input
                        label="Subject"
                        placeholder="e.g., Python"
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Description</label>
                      <textarea
                        className="flex min-h-[100px] w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        placeholder="What kind of questions will this bank contain?"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-none shadow-sm overflow-hidden">
                  <CardHeader className="border-b border-gray-50">
                    <CardTitle className="flex items-center text-lg">
                      <Tags className="w-5 h-5 mr-2 text-indigo-600" />
                      Tags & Organization
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6 pt-6">
                    <div className="flex space-x-3">
                      <div className="flex-1">
                        <Input
                          placeholder="Add a tag (e.g. beginner, arrays)..."
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                        />
                      </div>
                      <Button type="button" variant="secondary" className="rounded-xl px-6" onClick={addTag}>Add</Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {formData.tags.length === 0 ? (
                        <p className="text-sm text-gray-400 italic">No tags added yet.</p>
                      ) : (
                        formData.tags.map(tag => (
                          <span key={tag} className="inline-flex items-center px-4 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-100 transition-all hover:bg-indigo-100">
                            {tag}
                            <button type="button" onClick={() => removeTag(tag)} className="ml-2 hover:text-indigo-900">&times;</button>
                          </span>
                        ))
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                <Card className="border-none shadow-sm overflow-hidden">
                  <CardHeader className="bg-gray-50/50 border-b border-gray-100">
                    <CardTitle className="text-lg">Visibility & Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-8 pt-6">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">Difficulty Level</label>
                      <select
                        className="flex h-12 w-full rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all appearance-none cursor-pointer"
                        value={formData.difficulty_level}
                        onChange={(e) => setFormData({ ...formData, difficulty_level: e.target.value })}
                      >
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                        <option value="mixed">Mixed</option>
                      </select>
                    </div>

                    <div 
                      className={`p-5 rounded-2xl border-2 transition-all cursor-pointer group ${
                        formData.is_public ? 'border-indigo-600 bg-indigo-50/50' : 'border-gray-100 bg-gray-50/50 hover:border-gray-200'
                      }`}
                      onClick={() => setFormData({ ...formData, is_public: !formData.is_public })}
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className={`p-3 rounded-xl transition-colors ${formData.is_public ? 'bg-indigo-600 text-white' : 'bg-white text-gray-400 shadow-sm'}`}>
                          {formData.is_public ? <Globe className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
                        </div>
                        <div className={`w-12 h-6 rounded-full relative transition-colors ${formData.is_public ? 'bg-indigo-600' : 'bg-gray-300'}`}>
                          <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow-sm ${formData.is_public ? 'right-1' : 'left-1'}`} />
                        </div>
                      </div>
                      <p className={`text-lg font-black tracking-tight ${formData.is_public ? 'text-indigo-900' : 'text-gray-900'}`}>
                        {formData.is_public ? 'Public Bank' : 'Private Bank'}
                      </p>
                      <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                        {formData.is_public 
                          ? 'All recruiters in your organization can use questions from this bank.' 
                          : 'Only you can view and use questions from this bank for blueprints.'}
                      </p>
                    </div>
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
                  Create Bank <Save className="ml-2 w-6 h-6" />
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
