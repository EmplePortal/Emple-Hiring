'use client';

import { useEffect, useState } from 'react';
import { interviewService } from '@/services/interviewService';
import { InterviewAnalytics as AnalyticsData } from '@/types/interview';
import { BarChart3, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react';

export default function InterviewAnalytics() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      const data = await interviewService.getAnalytics();
      setAnalytics(data);
      setError(null);
    } catch (error: any) {
      console.error('Failed to load analytics:', error);
      setError(error?.response?.data?.detail || 'Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 dark:bg-gray-800 rounded w-48" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-gray-200 dark:bg-gray-800 rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="p-6">
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-6 text-center">
          <AlertCircle className="w-12 h-12 text-amber-600 dark:text-amber-400 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">No Analytics Available</h3>
          <p className="text-gray-600 dark:text-gray-400">
            {error || 'Schedule some interviews to see analytics data here.'}
          </p>
        </div>
      </div>
    );
  }

  const hasData = analytics.total_interviews > 0;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Interview Analytics</h2>

      {!hasData ? (
        <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-12 text-center">
          <BarChart3 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No Interview Data Yet</h3>
          <p className="text-gray-600 dark:text-gray-400 max-w-md mx-auto">
            Start scheduling interviews to see detailed analytics and insights about your hiring process.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-gray-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-800">
              <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Interviews</div>
              <div className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{analytics.total_interviews}</div>
            </div>
            <div className="bg-white dark:bg-gray-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-800">
              <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Average Rating</div>
              <div className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {analytics.average_rating > 0 ? analytics.average_rating.toFixed(1) : '0.0'}/5
              </div>
            </div>
            <div className="bg-white dark:bg-gray-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-800">
              <div className="text-sm text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-2">
                Selection Rate
                <TrendingUp className="w-4 h-4 text-green-600" />
              </div>
              <div className="text-3xl font-bold text-green-600 dark:text-green-400 mt-2">{analytics.selection_rate}%</div>
            </div>
            <div className="bg-white dark:bg-gray-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-800">
              <div className="text-sm text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-2">
                Rejection Rate
                <TrendingDown className="w-4 h-4 text-red-600" />
              </div>
              <div className="text-3xl font-bold text-red-600 dark:text-red-400 mt-2">{analytics.rejection_rate}%</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-gray-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-800">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Interviews by Round</h3>
              {Object.keys(analytics.interviews_by_round).length > 0 ? (
                <div className="space-y-3">
                  {Object.entries(analytics.interviews_by_round).map(([round, count]) => (
                    <div key={round} className="flex justify-between items-center">
                      <span className="text-sm text-gray-700 dark:text-gray-300">{round}</span>
                      <div className="flex items-center gap-3">
                        <div className="w-32 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                          <div
                            className="bg-indigo-600 h-2 rounded-full transition-all"
                            style={{
                              width: `${(count / analytics.total_interviews) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="text-sm font-medium w-8 text-right text-gray-900 dark:text-white">{count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">No round data available</p>
              )}
            </div>

            <div className="bg-white dark:bg-gray-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-800">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Interviews by Status</h3>
              {Object.keys(analytics.interviews_by_status).length > 0 ? (
                <div className="space-y-3">
                  {Object.entries(analytics.interviews_by_status).map(([status, count]) => (
                    <div key={status} className="flex justify-between items-center">
                      <span className="text-sm capitalize text-gray-700 dark:text-gray-300">{status.replace('_', ' ')}</span>
                      <div className="flex items-center gap-3">
                        <div className="w-32 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                          <div
                            className="bg-indigo-600 h-2 rounded-full transition-all"
                            style={{
                              width: `${(count / analytics.total_interviews) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="text-sm font-medium w-8 text-right text-gray-900 dark:text-white">{count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">No status data available</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
