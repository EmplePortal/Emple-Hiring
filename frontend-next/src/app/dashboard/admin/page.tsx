'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { Users, Building2, School, Briefcase, Clock, CheckCircle, XCircle } from 'lucide-react';
import { Bell } from 'lucide-react';

interface AdminMetrics {
  total_users: number;
  total_jobs: number;
  total_colleges: number;
  total_companies: number;
  total_applications: number;
  shortlisted: number;
  offers: number;
}

export default function AdminDashboard() {
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const response = await api.get('/admin/dashboard/');
        setMetrics(response.data);
      } catch (err) {
        console.error('Failed to fetch admin metrics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchMetrics();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-gray-200 rounded-xl" />
            ))}
          </div>
          <div className="h-96 bg-gray-200 rounded-xl" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Welcome Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Admin Overview</h1>
          <p className="text-gray-500 dark:text-gray-400">Monitor and manage the entire UPSCALE platform.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatsCard 
            label="Total Students" 
            value={metrics?.total_users || 0} 
            icon={Users} 
            trend="+12%" 
          />
          <StatsCard 
            label="Active Companies" 
            value={metrics?.total_companies || 0} 
            icon={Building2} 
            color="text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20" 
          />
          <StatsCard 
            label="Registered Colleges" 
            value={metrics?.total_colleges || 0} 
            icon={School} 
            color="text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20" 
          />
          <StatsCard 
            label="Live Job Postings" 
            value={metrics?.total_jobs || 0} 
            icon={Briefcase} 
            color="text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20" 
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Recent Activity / Approvals */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Pending Approvals</CardTitle>
                <CardDescription>Organizations waiting for platform access.</CardDescription>
              </div>
              <Button variant="outline" size="sm">View All</Button>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="py-4 flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">TechCorp Solutions Inc.</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Requested 2 hours ago • Company</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-700">Reject</Button>
                      <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700">Approve</Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions / Platform Health */}
          <Card>
            <CardHeader>
              <CardTitle>Platform Health</CardTitle>
              <CardDescription>System status and core metrics.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">API Latency</span>
                  <span className="font-semibold text-emerald-600">42ms</span>
                </div>
                <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className="w-[98%] h-full bg-emerald-500" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Database Load</span>
                  <span className="font-semibold text-indigo-600">12%</span>
                </div>
                <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className="w-[12%] h-full bg-indigo-500" />
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 space-y-3">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Broadcast Center</h4>
                <Button className="w-full justify-start" variant="outline">
                  <Bell className="w-4 h-4 mr-2" /> Send Global Alert
                </Button>
                <Button className="w-full justify-start" variant="outline">
                  <Users className="w-4 h-4 mr-2" /> Message All Colleges
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
