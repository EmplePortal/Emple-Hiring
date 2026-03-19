'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { 
  Users, 
  Search, 
  Filter, 
  CheckCircle, 
  XCircle, 
  Clock, 
  GraduationCap,
  Building2,
  Mail,
  MoreVertical,
  ChevronRight
} from 'lucide-react';

interface Student {
  id: number;
  full_name: string;
  email: string;
  degree: string;
  branch: string;
  cgpa: number;
  placement_status: string;
  is_verified_by_college: boolean;
}

export default function CollegeStudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const response = await api.get('/college/students');
        setStudents(response.data);
      } catch (err) {
        console.error('Failed to fetch students:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, []);

  const filteredStudents = students.filter(student => 
    student.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.branch?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleVerifyStudent = async (id: number) => {
    try {
      await api.post(`/college/students/${id}/verify`);
      setStudents(students.map(s => s.id === id ? { ...s, is_verified_by_college: true } : s));
    } catch (err) {
      console.error('Failed to verify student:', err);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-8">
          <div className="h-12 bg-gray-200 dark:bg-gray-800 rounded-xl max-w-2xl" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="h-64 bg-gray-200 dark:bg-gray-800 rounded-xl" />
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex-1 max-w-2xl relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-indigo-600 transition-colors" />
            <input 
              type="text"
              placeholder="Search by student name, email, or branch..." 
              className="w-full pl-12 h-14 text-lg rounded-2xl border-none shadow-sm focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/20 transition-all bg-white dark:bg-gray-900 dark:text-white"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center space-x-2">
            <Button variant="outline" className="h-14 px-6 rounded-2xl">
              <Filter className="w-5 h-5 mr-2" />
              Filters
            </Button>
            <Button className="h-14 px-6 rounded-2xl">
              Bulk Actions
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredStudents.length > 0 ? (
            filteredStudents.map((student) => (
              <Card key={student.id} className="hover:shadow-lg transition-all group border-none shadow-sm dark:bg-gray-900 overflow-hidden">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-lg uppercase">
                      {student.full_name.charAt(0)}
                    </div>
                    <Badge variant={student.is_verified_by_college ? 'success' : 'outline'}>
                      {student.is_verified_by_college ? 'Verified' : 'Pending'}
                    </Badge>
                  </div>
                  
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{student.full_name}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">{student.email}</p>
                  
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="p-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                      <p className="text-[10px] uppercase tracking-wider font-bold text-gray-400 mb-1">Branch</p>
                      <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 truncate">{student.branch || 'N/A'}</p>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                      <p className="text-[10px] uppercase tracking-wider font-bold text-gray-400 mb-1">CGPA</p>
                      <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">{student.cgpa || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-auto">
                    <Button variant="ghost" size="sm" className="text-indigo-600 dark:text-indigo-400">
                      View Profile
                    </Button>
                    {!student.is_verified_by_college && (
                      <Button size="sm" onClick={() => handleVerifyStudent(student.id)}>
                        Verify Student
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))
          ) : (
            <div className="col-span-full py-20 text-center">
              <div className="bg-gray-100 dark:bg-gray-800 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No students found</h3>
              <p className="text-gray-500 max-w-sm mx-auto">
                No students match your search criteria.
              </p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
