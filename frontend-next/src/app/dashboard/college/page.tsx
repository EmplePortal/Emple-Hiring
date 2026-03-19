'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { Users, GraduationCap, Building2, Briefcase, Calendar, ChevronRight } from 'lucide-react';
import Link from 'next/link';

interface Student {
  id: number;
  full_name: string;
  email: string;
  placement_status: string;
}

export default function CollegeDashboard() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const response = await api.get('/college/students/');
        setStudents(response.data);
      } catch (err) {
        console.error('Failed to fetch college students:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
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
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">College Dashboard</h1>
            <p className="text-gray-500">Manage your students and their placement journeys.</p>
          </div>
          <div className="flex items-center space-x-3">
            <Link href="/dashboard/college/jobs">
              <Button variant="outline" className="h-11 px-6 rounded-xl">
                <Calendar className="w-5 h-5 mr-2" />
                Schedule Drive
              </Button>
            </Link>
            <Link href="/dashboard/college/students">
              <Button className="h-11 px-6 rounded-xl shadow-lg hover:shadow-indigo-100 transition-all">
                <GraduationCap className="w-5 h-5 mr-2" />
                Add Students
              </Button>
            </Link>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatsCard 
            label="Registered Students" 
            value={students.length} 
            icon={GraduationCap} 
            trend="+5% this week"
          />
          <StatsCard 
            label="Placed Students" 
            value={students.filter(s => s.placement_status === 'placed').length} 
            icon={Users} 
            color="text-emerald-600 bg-emerald-50"
          />
          <StatsCard 
            label="Active Job Drives" 
            value="12" 
            icon={Building2} 
            color="text-amber-600 bg-amber-50"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Students Placement Status */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Student Activity</CardTitle>
                <CardDescription>Monitor placement progress across all departments.</CardDescription>
              </div>
              <Button variant="ghost" size="sm" className="text-indigo-600">View All</Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto -mx-6">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/50 text-xs font-bold text-gray-400 uppercase tracking-wider">
                      <th className="px-6 py-4">Student Name</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Placement Status</th>
                      <th className="px-6 py-4 text-right">Profile</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {students.slice(0, 6).map((student) => (
                      <tr key={student.id} className="hover:bg-gray-50/50 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-xs uppercase">
                              {student.full_name.charAt(0)}
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-gray-900">{student.full_name}</p>
                              <p className="text-xs text-gray-500">{student.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant="outline" className="text-emerald-600 border-emerald-100 bg-emerald-50">Active</Badge>
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant={student.placement_status === 'placed' ? 'success' : 'warning'}>
                            {student.placement_status === 'placed' ? 'Placed' : 'Searching'}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Button variant="ghost" size="sm" className="group-hover:text-indigo-600">
                            Details <ChevronRight className="ml-1 w-4 h-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Placement Statistics / Analytics */}
          <Card>
            <CardHeader>
              <CardTitle>Analytics Summary</CardTitle>
              <CardDescription>Platform insights for your college.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Placement Rate</span>
                  <span className="font-semibold text-emerald-600">68%</span>
                </div>
                <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className="w-[68%] h-full bg-emerald-500" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Job Match Score</span>
                  <span className="font-semibold text-indigo-600">92%</span>
                </div>
                <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className="w-[92%] h-full bg-indigo-500" />
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 space-y-3">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Quick Actions</h4>
                <Button className="w-full justify-start" variant="outline">
                  <Briefcase className="w-4 h-4 mr-2" /> Share Job Opportunities
                </Button>
                <Button className="w-full justify-start" variant="outline">
                  <Building2 className="w-4 h-4 mr-2" /> Connect with Companies
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
