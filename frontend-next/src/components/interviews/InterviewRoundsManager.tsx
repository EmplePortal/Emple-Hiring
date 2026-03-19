'use client';

import React, { useEffect, useState } from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { interviewService } from '@/services/interviewService';
import { InterviewRoundType } from '@/types/interview';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Clock, 
  Users,
  X,
  Save,
  AlertCircle
} from 'lucide-react';

interface InterviewRound {
  id?: number;
  round_name: string;
  round_type: string;
  round_order: number;
  duration_minutes: number;
  description?: string;
  is_active: boolean;
}

interface InterviewRoundsManagerProps {
  jobId?: number;
  onRoundsChange?: (rounds: any[]) => void;
}

export default function InterviewRoundsManager({ jobId, onRoundsChange }: InterviewRoundsManagerProps) {
  const [rounds, setRounds] = useState<InterviewRound[]>([]);
  const [loading, setLoading] = useState(jobId ? true : false);
  const [showForm, setShowForm] = useState(false);
  const [editingRound, setEditingRound] = useState<InterviewRound | null>(null);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState<{
    round_name: string;
    round_type: InterviewRoundType;
    round_order: number;
    duration_minutes: number;
    description: string;
  }>({
    round_name: '',
    round_type: 'technical',
    round_order: 1,
    duration_minutes: 60,
    description: ''
  });

  useEffect(() => {
    if (jobId) {
      loadRounds();
    }
  }, [jobId]);

  const loadRounds = async () => {
    if (!jobId) return;
    try {
      const data = await interviewService.getRoundsByJob(jobId);
      setRounds(data);
    } catch (error) {
      console.error('Failed to load rounds:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (jobId) {
      setSaving(true);
      try {
        if (editingRound && editingRound.id) {
          await interviewService.updateRound(editingRound.id, formData);
        } else {
          await interviewService.createRound({
            job_id: jobId,
            ...formData
          });
        }
        await loadRounds();
        resetForm();
      } catch (error) {
        console.error('Failed to save round:', error);
        alert('Failed to save interview round. Please try again.');
      } finally {
        setSaving(false);
      }
    } else {
      // Local mode for job creation
      if (editingRound) {
        const updatedRounds = rounds.map(r => 
          r === editingRound ? { ...formData, is_active: true } : r
        );
        setRounds(updatedRounds);
        onRoundsChange?.(updatedRounds);
      } else {
        const newRound = { ...formData, is_active: true };
        const updatedRounds = [...rounds, newRound];
        setRounds(updatedRounds);
        onRoundsChange?.(updatedRounds);
      }
      resetForm();
    }
  };

  const handleEdit = (round: InterviewRound) => {
    setEditingRound(round);
    setFormData({
      round_name: round.round_name,
      round_type: round.round_type as InterviewRoundType,
      round_order: round.round_order,
      duration_minutes: round.duration_minutes,
      description: round.description || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (roundId?: number, roundIndex?: number) => {
    if (!confirm('Are you sure you want to delete this interview round?')) return;
    
    if (jobId && roundId) {
      try {
        await interviewService.deleteRound(roundId);
        await loadRounds();
      } catch (error) {
        console.error('Failed to delete round:', error);
        alert('Failed to delete interview round. Please try again.');
      }
    } else {
      // Local mode
      const updatedRounds = rounds.filter((_, index) => index !== roundIndex);
      setRounds(updatedRounds);
      onRoundsChange?.(updatedRounds);
    }
  };

  const resetForm = () => {
    setFormData({
      round_name: '',
      round_type: 'technical',
      round_order: rounds.length + 1,
      duration_minutes: 60,
      description: ''
    });
    setEditingRound(null);
    setShowForm(false);
  };

  const getRoundTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      technical: 'Technical',
      managerial: 'Managerial',
      hr: 'HR',
      behavioral: 'Behavioral',
      case_study: 'Case Study'
    };
    return labels[type] || type;
  };

  const getRoundTypeColor = (type: string) => {
    const colors: Record<string, 'default' | 'success' | 'warning' | 'error'> = {
      technical: 'default',
      managerial: 'warning',
      hr: 'success',
      behavioral: 'default',
      case_study: 'warning'
    };
    return colors[type] || 'default';
  };

  if (loading) {
    return (
      <Card className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 dark:bg-gray-800 rounded w-48" />
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-20 bg-gray-200 dark:bg-gray-800 rounded" />
            ))}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 border-none shadow-sm dark:bg-gray-900">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">Interview Rounds</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Configure interview rounds for this job
          </p>
        </div>
        {!showForm && (
          <Button 
            onClick={() => {
              setFormData({ ...formData, round_order: rounds.length + 1 });
              setShowForm(true);
            }}
            size="sm"
            className="rounded-lg"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Round
          </Button>
        )}
      </div>

      {showForm && (
        <Card className="p-4 mb-6 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-semibold text-gray-900 dark:text-white">
              {editingRound ? 'Edit Round' : 'New Round'}
            </h4>
            <button
              onClick={resetForm}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Round Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.round_name}
                  onChange={(e) => setFormData({ ...formData, round_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                  placeholder="e.g., Technical Round"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Round Type
                </label>
                <select
                  required
                  value={formData.round_type}
                  onChange={(e) => setFormData({ ...formData, round_type: e.target.value as InterviewRoundType })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="technical">Technical</option>
                  <option value="managerial">Managerial</option>
                  <option value="hr">HR</option>
                  <option value="behavioral">Behavioral</option>
                  <option value="case_study">Case Study</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Round Order
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={formData.round_order}
                  onChange={(e) => setFormData({ ...formData, round_order: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Duration (minutes)
                </label>
                <input
                  type="number"
                  required
                  min="15"
                  step="15"
                  value={formData.duration_minutes}
                  onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Description (Optional)
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                placeholder="Brief description of this round..."
              />
            </div>
            
            <div className="flex items-center justify-end space-x-3">
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                <Save className="w-4 h-4 mr-2" />
                {editingRound ? 'Update Round' : 'Create Round'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {!showForm && rounds.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 dark:bg-gray-800 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700">
          <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            No Interview Rounds Yet
          </h4>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            Create interview rounds to start scheduling interviews for this job.
          </p>
          <Button 
            onClick={() => {
              setFormData({ ...formData, round_order: 1 });
              setShowForm(true);
            }}
            size="sm"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create First Round
          </Button>
        </div>
      ) : (
        rounds.length > 0 && (
          <div className="space-y-3">
            {rounds
              .sort((a, b) => a.round_order - b.round_order)
              .map((round, index) => (
                <div
                  key={round.id || `round-${index}`}
                  className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
                >
                  <div className="flex items-center space-x-4 flex-1">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 font-bold">
                      {round.round_order}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-gray-900 dark:text-white">
                          {round.round_name}
                        </h4>
                        <Badge variant={getRoundTypeColor(round.round_type)}>
                          {getRoundTypeLabel(round.round_type)}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {round.duration_minutes} mins
                        </span>
                        {round.description && (
                          <span className="line-clamp-1">{round.description}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(round)}
                      className="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(round.id, index)}
                      className="text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
          </div>
        )
      )}
    </Card>
  );
}
