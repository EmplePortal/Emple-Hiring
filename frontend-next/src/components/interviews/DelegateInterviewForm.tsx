'use client';

import { useState } from 'react';
import { interviewService } from '@/services/interviewService';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Loader2, UserPlus, Info } from 'lucide-react';

interface DelegateInterviewFormProps {
  interviewId: number;
  candidateName: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function DelegateInterviewForm({
  interviewId,
  candidateName,
  onSuccess,
  onCancel,
}: DelegateInterviewFormProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    new_interviewer_user_id: 0,
    new_interviewer_name: '',
    new_interviewer_email: '',
    new_interviewer_designation: '',
    transfer_notes: '',
    remove_current_interviewer: true,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.new_interviewer_email || !formData.new_interviewer_name) {
      alert('Please fill in required fields');
      return;
    }

    setLoading(true);
    try {
      await interviewService.delegateInterview(interviewId, formData);
      onSuccess?.();
    } catch (error) {
      console.error('Failed to delegate interview:', error);
      alert('Failed to delegate interview. Please ensure the interviewer ID is correct.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-indigo-50 p-4 rounded-xl flex items-start space-x-3 border border-indigo-100">
        <Info className="w-5 h-5 text-indigo-600 mt-0.5 flex-shrink-0" />
        <div className="text-sm text-indigo-800">
          <p className="font-bold">Delegation Note</p>
          <p>Transferring interview for <strong>{candidateName}</strong>. All candidate information, previous scores, and resumes will be automatically shared with the new interviewer.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Interviewer User ID"
          type="number"
          placeholder="e.g. 123"
          value={formData.new_interviewer_user_id || ''}
          onChange={(e) => setFormData({ ...formData, new_interviewer_user_id: parseInt(e.target.value) })}
          required
        />
        <Input
          label="Interviewer Name"
          placeholder="Full Name"
          value={formData.new_interviewer_name}
          onChange={(e) => setFormData({ ...formData, new_interviewer_name: e.target.value })}
          required
        />
        <Input
          label="Interviewer Email"
          type="email"
          placeholder="email@company.com"
          value={formData.new_interviewer_email}
          onChange={(e) => setFormData({ ...formData, new_interviewer_email: e.target.value })}
          required
        />
        <Input
          label="Interviewer Designation"
          placeholder="e.g. Senior SDE"
          value={formData.new_interviewer_designation}
          onChange={(e) => setFormData({ ...formData, new_interviewer_designation: e.target.value })}
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700 block">Transfer Notes / Briefing</label>
        <textarea
          className="w-full min-h-[100px] rounded-xl border border-gray-200 p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
          placeholder="Provide any specific points or feedback for the new interviewer..."
          value={formData.transfer_notes}
          onChange={(e) => setFormData({ ...formData, transfer_notes: e.target.value })}
        />
      </div>

      <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
        <button
          type="button"
          onClick={() => setFormData({ ...formData, remove_current_interviewer: !formData.remove_current_interviewer })}
          className={`w-10 h-5 rounded-full relative transition-colors ${formData.remove_current_interviewer ? 'bg-indigo-600' : 'bg-gray-300'}`}
        >
          <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${formData.remove_current_interviewer ? 'right-1' : 'left-1'}`} />
        </button>
        <span className="text-sm font-medium text-gray-700">Remove me from this interview after transfer</span>
      </div>

      <div className="flex items-center space-x-4 pt-4 border-t border-gray-100">
        <Button
          type="button"
          variant="outline"
          className="flex-1 rounded-xl h-12"
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          className="flex-[2] rounded-xl h-12 shadow-lg shadow-indigo-100"
          disabled={loading}
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <>
              <UserPlus className="w-5 h-5 mr-2" />
              Delegate Interview
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
