'use client';

import { useState, useEffect } from 'react';
import { interviewService } from '@/services/interviewService';
import { InterviewRound, CreateInterview, InterviewMode } from '@/types/interview';

interface ScheduleInterviewFormProps {
  applicationId: number;
  jobId: number;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function ScheduleInterviewForm({
  applicationId,
  jobId,
  onSuccess,
  onCancel,
}: ScheduleInterviewFormProps) {
  const [rounds, setRounds] = useState<InterviewRound[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<CreateInterview>({
    application_id: applicationId,
    round_id: 0,
    scheduled_at: '',
    duration_minutes: 60,
    mode: 'google_meet',
    location: '',
    notes: '',
    interviewers: [
      {
        interviewer_user_id: 0,
        interviewer_name: '',
        interviewer_email: '',
        interviewer_designation: '',
        is_primary: true,
      },
    ],
  });

  useEffect(() => {
    loadRounds();
  }, [jobId]);

  const loadRounds = async () => {
    try {
      const data = await interviewService.getRoundsByJob(jobId);
      setRounds(data);
      if (data.length > 0) {
        setFormData((prev) => ({ ...prev, round_id: data[0].id }));
      }
    } catch (error) {
      console.error('Failed to load rounds:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.scheduled_at) {
      alert('Please select a date and time');
      return;
    }

    setLoading(true);
    try {
      // THE FIX: Do not use .toISOString() as it converts local selection to UTC
      // Instead, we send the raw local string which the backend interprets as UTC
      // or we handle it manually to keep the "wall clock" time you selected.
      const payload = {
        ...formData,
        scheduled_at: formData.scheduled_at, // Send "YYYY-MM-DDTHH:mm" exactly as picked
      };

      await interviewService.scheduleInterview(payload);
      onSuccess?.();
    } catch (error) {
      console.error('Failed to schedule interview:', error);
      alert('Failed to schedule interview');
    } finally {
      setLoading(false);
    }
  };

  const addInterviewer = () => {
    setFormData((prev) => ({
      ...prev,
      interviewers: [
        ...prev.interviewers,
        {
          interviewer_user_id: 0,
          interviewer_name: '',
          interviewer_email: '',
          interviewer_designation: '',
          is_primary: false,
        },
      ],
    }));
  };

  const removeInterviewer = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      interviewers: prev.interviewers.filter((_, i) => i !== index),
    }));
  };

  const updateInterviewer = (index: number, field: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      interviewers: prev.interviewers.map((interviewer, i) =>
        i === index ? { ...interviewer, [field]: value } : interviewer
      ),
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block text-sm font-medium mb-2">Interview Round</label>
        <select
          value={formData.round_id}
          onChange={(e) => setFormData({ ...formData, round_id: Number(e.target.value) })}
          className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          required
        >
          <option value="">Select Round</option>
          {rounds.map((round) => (
            <option key={round.id} value={round.id}>
              {round.round_name} ({round.round_type})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Scheduled Date & Time</label>
        <input
          type="datetime-local"
          value={formData.scheduled_at}
          onChange={(e) => setFormData({ ...formData, scheduled_at: e.target.value })}
          className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Duration (minutes)</label>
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
        <label className="block text-sm font-medium mb-2">Interview Mode</label>
        <select
          value={formData.mode}
          onChange={(e) => setFormData({ ...formData, mode: e.target.value as InterviewMode })}
          className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          required
        >
          <option value="google_meet">Google Meet</option>
          <option value="zoom">Zoom</option>
          <option value="built_in">Built-in Video</option>
          <option value="in_person">In Person</option>
        </select>
      </div>

      {formData.mode === 'in_person' && (
        <div>
          <label className="block text-sm font-medium mb-2">Location</label>
          <input
            type="text"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            placeholder="Enter location"
          />
        </div>
      )}

      <div>
        <label className="block text-sm font-medium mb-2">Notes</label>
        <textarea
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          rows={3}
          placeholder="Additional notes"
        />
      </div>

      <div>
        <div className="flex justify-between items-center mb-2">
          <label className="block text-sm font-medium">Interviewers</label>
          <button
            type="button"
            onClick={addInterviewer}
            className="text-sm text-indigo-600 hover:text-indigo-700"
          >
            + Add Interviewer
          </button>
        </div>
        {formData.interviewers.map((interviewer, index) => (
          <div key={index} className="glass p-4 rounded-lg mb-3 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Interviewer {index + 1}</span>
              {formData.interviewers.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeInterviewer(index)}
                  className="text-sm text-red-600 hover:text-red-700"
                >
                  Remove
                </button>
              )}
            </div>
            <input
              type="text"
              value={interviewer.interviewer_name}
              onChange={(e) => updateInterviewer(index, 'interviewer_name', e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              placeholder="Name"
              required
            />
            <input
              type="email"
              value={interviewer.interviewer_email}
              onChange={(e) => updateInterviewer(index, 'interviewer_email', e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              placeholder="Email"
              required
            />
            <input
              type="text"
              value={interviewer.interviewer_designation}
              onChange={(e) => updateInterviewer(index, 'interviewer_designation', e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              placeholder="Designation"
            />
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={interviewer.is_primary}
                onChange={(e) => updateInterviewer(index, 'is_primary', e.target.checked)}
                className="mr-2"
              />
              <span className="text-sm">Primary Interviewer</span>
            </label>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={loading}
          className="flex-1 bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? 'Scheduling...' : 'Schedule Interview'}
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
