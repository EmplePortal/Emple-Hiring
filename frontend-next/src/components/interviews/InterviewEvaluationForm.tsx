'use client';

import { useState } from 'react';
import { interviewService } from '@/services/interviewService';
import { CreateInterviewEvaluation, InterviewDecision } from '@/types/interview';

interface InterviewEvaluationFormProps {
  interviewId: number;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function InterviewEvaluationForm({
  interviewId,
  onSuccess,
  onCancel,
}: InterviewEvaluationFormProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<CreateInterviewEvaluation>({
    interview_id: interviewId,
    technical_skills: 0,
    communication: 0,
    problem_solving: 0,
    cultural_fit: 0,
    overall_rating: 0,
    strengths: '',
    weaknesses: '',
    comments: '',
    decision: 'on_hold',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await interviewService.submitEvaluation(formData);
      onSuccess?.();
    } catch (error) {
      console.error('Failed to submit evaluation:', error);
      alert('Failed to submit evaluation');
    } finally {
      setLoading(false);
    }
  };

  const RatingInput = ({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) => (
    <div>
      <label className="block text-sm font-medium mb-2">{label}</label>
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((rating) => (
          <button
            key={rating}
            type="button"
            onClick={() => onChange(rating)}
            className={`w-12 h-12 rounded-lg border-2 transition-all ${
              value >= rating
                ? 'bg-indigo-600 border-indigo-600 text-white'
                : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400'
            }`}
          >
            {rating}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <h2 className="text-2xl font-bold">Interview Evaluation</h2>

      <RatingInput
        label="Technical Skills"
        value={formData.technical_skills || 0}
        onChange={(v) => setFormData({ ...formData, technical_skills: v })}
      />

      <RatingInput
        label="Communication"
        value={formData.communication || 0}
        onChange={(v) => setFormData({ ...formData, communication: v })}
      />

      <RatingInput
        label="Problem Solving"
        value={formData.problem_solving || 0}
        onChange={(v) => setFormData({ ...formData, problem_solving: v })}
      />

      <RatingInput
        label="Cultural Fit"
        value={formData.cultural_fit || 0}
        onChange={(v) => setFormData({ ...formData, cultural_fit: v })}
      />

      <RatingInput
        label="Overall Rating *"
        value={formData.overall_rating}
        onChange={(v) => setFormData({ ...formData, overall_rating: v })}
      />

      <div>
        <label className="block text-sm font-medium mb-2">Strengths</label>
        <textarea
          value={formData.strengths}
          onChange={(e) => setFormData({ ...formData, strengths: e.target.value })}
          className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          rows={3}
          placeholder="What are the candidate's strengths?"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Weaknesses</label>
        <textarea
          value={formData.weaknesses}
          onChange={(e) => setFormData({ ...formData, weaknesses: e.target.value })}
          className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          rows={3}
          placeholder="What are the candidate's weaknesses?"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Comments</label>
        <textarea
          value={formData.comments}
          onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
          className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          rows={4}
          placeholder="Additional comments about the interview"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Final Decision *</label>
        <select
          value={formData.decision}
          onChange={(e) => setFormData({ ...formData, decision: e.target.value as InterviewDecision })}
          className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          required
        >
          <option value="on_hold">On Hold</option>
          <option value="selected">Selected</option>
          <option value="rejected">Rejected</option>
          <option value="move_to_next_round">Move to Next Round</option>
        </select>
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={loading || formData.overall_rating === 0}
          className="flex-1 bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? 'Submitting...' : 'Submit Evaluation'}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-3 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
