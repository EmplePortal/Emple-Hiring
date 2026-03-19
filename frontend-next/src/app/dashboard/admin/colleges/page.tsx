'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { School, Search, Filter, CheckCircle, XCircle, Clock, ChevronRight, MapPin, ExternalLink, Mail, Phone, Globe, GraduationCap, Users } from 'lucide-react';

interface College {
  id: number;
  name: string;
  email: string;
  location: string;
  is_approved: boolean;
  website: string;
  student_count: number;
}

export default function AdminCollegesPage() {
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchColleges = async () => {
      try {
        const response = await api.get('/admin/colleges');
        setColleges(response.data);
      } catch (err) {
        console.error('Failed to fetch colleges:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchColleges();
  }, []);

  const handleApprove = async (id: number) => {
    try {
      await api.post(`/admin/colleges/${id}/approve`);
      setColleges(colleges.map(c => c.id === id ? { ...c, is_approved: true } : c));
    } catch (err) {
      console.error('Failed to approve college:', err);
    }
  };

  const filteredColleges = colleges.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-8">
          <div className="h-12 bg-gray-200 rounded-xl max-w-2xl" />
          <div className="h-96 bg-gray-200 rounded-xl" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header and Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex-1 max-w-2xl relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-indigo-600 transition-colors" />
            <input 
              type="text"
              placeholder="Search colleges by name or email..." 
              className="w-full pl-12 h-14 text-lg rounded-2xl border-none shadow-sm focus:ring-4 focus:ring-indigo-50 transition-all bg-white"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="flex items-center space-x-3">
            <Button variant="outline" className="rounded-xl h-12">
              <Filter className="w-5 h-5 mr-2" /> Filters
            </Button>
            <Button className="rounded-xl h-12 shadow-lg">
              Onboard College
            </Button>
          </div>
        </div>

        {/* Colleges Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {filteredColleges.length === 0 ? (
            <div className="col-span-full py-20 text-center space-y-4 bg-white rounded-2xl border border-gray-100">
              <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto text-gray-300">
                <School className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">No colleges found</h3>
              <p className="text-gray-500 max-w-sm mx-auto">Try adjusting your search or filters.</p>
            </div>
          ) : (
            filteredColleges.map((college) => (
              <Card key={college.id} className="group hover:border-indigo-600 transition-all duration-300 overflow-hidden">
                <CardHeader className="bg-gray-50/50 flex flex-row items-center justify-between py-4">
                  <Badge variant={college.is_approved ? 'success' : 'warning'}>
                    {college.is_approved ? 'Approved' : 'Pending Verification'}
                  </Badge>
                  <p className="text-xs text-gray-400">College ID: #{college.id}</p>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-14 h-14 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-lg uppercase shadow-inner">
                        <School className="w-8 h-8" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <h3 className="text-lg font-bold text-gray-900 leading-tight">{college.name}</h3>
                        </div>
                        <p className="text-sm font-medium text-gray-500 flex items-center">
                          <MapPin className="w-4 h-4 mr-1.5" />
                          {college.location || 'India'}
                        </p>
                        <p className="text-xs text-indigo-600 font-bold flex items-center">
                          <Users className="w-4 h-4 mr-1.5" />
                          {college.student_count || 1240} Registered Students
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-gray-100 pt-6">
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <Mail className="w-4 h-4 text-gray-400" />
                      <span>{college.email}</span>
                    </div>
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <Globe className="w-4 h-4 text-gray-400" />
                      <span>{college.website || 'college.edu'}</span>
                    </div>
                  </div>
                </CardContent>
                <div className="px-6 pb-6 pt-2 flex items-center justify-between">
                  <Button variant="ghost" size="sm" className="text-indigo-600 font-bold">
                    View Placement Report
                  </Button>
                  <div className="flex items-center space-x-2">
                    {!college.is_approved && (
                      <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 font-bold" onClick={() => handleApprove(college.id)}>
                        Approve College
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50 font-bold">
                      Suspend
                    </Button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
