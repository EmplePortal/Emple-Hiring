'use client';

import { useEffect, useState } from 'react';
import { interviewService } from '@/services/interviewService';
import { InterviewRound, CreateInterviewRound, InterviewRoundType } from '@/types/interview';
import { Badge } from '../ui/Badge';

interface InterviewRoundManagerProps {
  jobId: number;
}

export default function InterviewRoundManager({ jobId }: InterviewRoundManagerProps) {
  const [rounds, setRounds] = useState<InterviewRound[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<CreateInterviewRound>({
    job_id: jobId,
    round_name: '',
    round_type: 'technical',
    round_order: 1,
    description: '',
    duration_minutes: 60,
  });

  useEffect(() => {
    loadRounds();
  }, [jobId]);

  const loadRounds = async () => {
    try {
      const data = await interviewService.getRoundsByJob(jobId);
      setRounds(data);
      if (data.length > 0) {
        setFormData((prev) => ({ ...prev, round_order: data.length + 1 }));
      }
    } catch (error) {
      console.error('Failed to load rounds:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await interviewService.createRound(formData);
      setShowForm(false);
      setFormData({
        job_id: jobId,
        round_name: '',
        round_type: 'technical',
        round_order: rounds.length + 1,
        description: '',
        duration_minutes: 60,
      });
      loadRounds();
    } catch (error) {
      console.error('Failed to create round:', error);
      alert('Failed to create round');
    }
  };

  const getRoundTypeBadge = (type: string) => {
    const variants: Record<string, 'default' | 'success' | 'warning' | 'indigo'> = {
      technical: 'indigo',
      managerial: 'success',
      hr: 'warning',
      behavioral: 'default',
      case_study: 'default',
    };
    return <Badge variant={variants[type] || 'default'}>{type}</Badge>;
  };

  if (loading) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Interview Rounds</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
        >
          {showForm ? 'Cancel' : '+ Add Round'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="glass p-6 rounded-lg space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Round Name *</label>
            <input
              type="text"
              value={formData.round_name}
              onChange={(e) => setFormData({ ...formData, round_name: e.target.value })}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              placeholder="e.g., Technical Round 1"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Round Type *</label>
            <select
              value={formData.round_type}
              onChange={(e) => setFormData({ ...formData, round_type: e.target.value as InterviewRoundType })}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              required
            >
              <option value="technical">Technical</option>
              <option value="managerial">Managerial</option>
              <option value="hr">HR</option>
              <option value="behavioral">Behavioral</option>
              <option value="case_study">Case Study</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Round Order *</label>
            <input
              type="number"
              value={formData.round_order}
              onChange={(e) => setFormData({ ...formData, round_order: Number(e.target.value) })}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              min="1"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Duration (minutes) *</label>
            <input
              type="number"
              value={formData.duration_minutes}
              onChange={(e) => setFormData({ ...formData, duration_minutes: Number(e.target.value) })}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              min="15"
              step="15"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              rows={3}
              placeholder="Describe what this round will cover"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700"
          >
            Create Round
          </button>
        </form>
      )}

      <div className="space-y-4">
        {rounds.length === 0 ? (
          <div className="glass p-6 rounded-lg text-center text-slate-600 dark:text-slate-400">
            No interview rounds configured yet. Add your first round to get started.
          </div>
        ) : (
          rounds.map((round) => (
            <div key={round.id} className="glass p-6 rounded-lg">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <div className="font-bold text-lg">{round.round_name}</div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">
                    Round {round.round_order} • {round.duration_minutes} minutes
                  </div>
                </div>
                <div className="flex gap-2">
                  {getRoundTypeBadge(round.round_type)}
                  {round.is_active ? (
                    <Badge variant="success">Active</Badge>
                  ) : (
                    <Badge variant="error">Inactive</Badge>
                  )}
                </div>
              </div>
              {round.description && (
                <p className="text-sm text-slate-600 dark:text-slate-400">{round.description}</p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
