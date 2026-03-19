'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button, cn } from '@/components/ui/Button';
import { motion } from 'framer-motion';
import { api } from '@/services/api';
import { 
  Briefcase,
  Zap, 
  Building2, 
  MapPin, 
  Search, 
  Filter, 
  ChevronRight, 
  Calendar,
  IndianRupee,
  Clock,
  Users
} from 'lucide-react';
import Link from 'next/link';

interface Job {
  id: number;
  title: string;
  company_name: string;
  location: string;
  type: string;
  salary_range: string;
  deadline: string;
  description: string;
  status: string;
}

export default function StudentJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const response = await api.get('/jobs/');
        setJobs(response.data);
      } catch (err) {
        console.error('Failed to fetch jobs:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchJobs();
  }, []);

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         job.company_name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === 'all' || job.type === filterType;
    return matchesSearch && matchesType && job.status === 'open';
  });

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-10">
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="h-16 bg-muted rounded-2xl flex-1" />
            <div className="h-16 bg-muted rounded-2xl w-full lg:w-96" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="h-80 bg-muted rounded-[2.5rem]" />
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-12 pb-12">
        {/* Header and Search */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-8">
          <div className="flex-1 max-w-3xl relative group">
            <div className="absolute inset-0 bg-primary/5 rounded-[2rem] blur-2xl opacity-0 group-focus-within:opacity-100 transition-opacity" />
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-muted-foreground group-focus-within:text-primary transition-all z-10" />
            <input 
              placeholder="Search by role, company, or tech stack..." 
              className="w-full bg-card/40 backdrop-blur-xl border border-border/50 group-hover:border-primary/30 group-focus-within:border-primary/50 rounded-[2rem] py-5 pl-16 pr-6 text-lg font-bold tracking-tight focus:ring-8 focus:ring-primary/5 focus:bg-background transition-all placeholder:text-muted-foreground/40 z-0 shadow-premium"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="flex items-center space-x-3 bg-muted/30 p-2 rounded-[2rem] border border-border/50 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: 'All Roles', icon: Briefcase },
              { id: 'full_time', label: 'Full-time', icon: Clock },
              { id: 'internship', label: 'Internship', icon: Zap }
            ].map((tab) => {
              const TabIcon = tab.icon;
              return (
                <button 
                  key={tab.id}
                  onClick={() => setFilterType(tab.id)}
                  className={cn(
                    "flex items-center space-x-2 px-6 py-3 rounded-2xl text-sm font-black transition-all duration-500 whitespace-nowrap",
                    filterType === tab.id 
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-105" 
                      : "text-muted-foreground hover:bg-muted/50 hover:text-primary"
                  )}
                >
                  <TabIcon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
            <div className="h-8 w-[1px] bg-border/50 mx-2" />
            <Button variant="ghost" size="sm" className="rounded-xl font-black text-muted-foreground hover:text-primary">
              <Filter className="w-4 h-4 mr-2" /> Filters
            </Button>
          </div>
        </div>

        {/* Job Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
          {filteredJobs.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="col-span-full py-32 text-center space-y-8 bg-card/20 backdrop-blur-xl rounded-[3rem] border border-dashed border-border/50"
            >
              <div className="relative inline-block">
                <div className="absolute inset-0 bg-primary/10 blur-3xl rounded-full" />
                <div className="relative w-24 h-24 bg-muted/50 rounded-[2rem] flex items-center justify-center mx-auto text-muted-foreground/30">
                  <Search className="w-12 h-12" />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-3xl font-black text-foreground tracking-tighter">No matches found</h3>
                <p className="text-muted-foreground font-bold max-w-sm mx-auto">We couldn't find any roles matching your current search. Try broadening your criteria.</p>
              </div>
              <Button 
                variant="outline" 
                onClick={() => { setSearchQuery(''); setFilterType('all'); }}
                className="rounded-2xl h-14 px-10 border-2 font-black tracking-tight"
              >
                Reset Discover Feed
              </Button>
            </motion.div>
          ) : (
            filteredJobs.map((job, index) => (
              <motion.div
                key={job.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="flex flex-col group hover:shadow-premium-hover hover:-translate-y-2 transition-all duration-500 border-none bg-card/40 backdrop-blur-xl rounded-[2.5rem] overflow-hidden relative">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 blur-3xl pointer-events-none group-hover:bg-primary/10 transition-colors" />
                  
                  <CardHeader className="p-8 pb-4 relative z-10">
                    <div className="flex justify-between items-start mb-6">
                      <div className="w-16 h-16 rounded-[1.5rem] bg-card border border-border/50 shadow-sm flex items-center justify-center text-primary group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                        <Building2 className="w-8 h-8" />
                      </div>
                      <Badge variant="outline" className="h-8 px-4 text-[10px] font-black uppercase tracking-widest rounded-xl bg-muted/30 border-border/50 group-hover:bg-primary/10 group-hover:text-primary group-hover:border-primary/20 transition-colors">
                        {job.type?.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                    <CardTitle className="text-2xl font-black tracking-tighter group-hover:text-primary transition-colors leading-tight">{job.title}</CardTitle>
                    <CardDescription className="text-base font-bold text-muted-foreground mt-1 group-hover:text-foreground transition-colors">{job.company_name}</CardDescription>
                  </CardHeader>

                  <CardContent className="p-8 pt-4 flex-1 space-y-6 relative z-10">
                    <div className="flex flex-wrap gap-3">
                      <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-muted/40 border border-border/30 text-xs font-bold text-muted-foreground">
                        <MapPin className="w-3.5 h-3.5 text-primary" />
                        <span>{job.location}</span>
                      </div>
                      <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-muted/40 border border-border/30 text-xs font-bold text-muted-foreground">
                        <IndianRupee className="w-3.5 h-3.5 text-primary" />
                        <span>{job.salary_range}</span>
                      </div>
                    </div>
                    
                    <div className="pt-6 border-t border-border/30">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2 text-[10px] font-black uppercase tracking-wider text-muted-foreground/60">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Ends {new Date(job.deadline).toLocaleDateString()}</span>
                        </div>
                        <div className="flex -space-x-2">
                          {[1, 2, 3].map(i => (
                            <div key={i} className="w-6 h-6 rounded-full border-2 border-background bg-muted flex items-center justify-center overflow-hidden">
                              <div className="w-full h-full bg-gradient-to-tr from-slate-200 to-slate-300" />
                            </div>
                          ))}
                          <div className="w-6 h-6 rounded-full border-2 border-background bg-primary flex items-center justify-center text-[8px] font-black text-white">
                            +12
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>

                  <CardFooter className="p-8 pt-0 relative z-10">
                    <Link href={`/dashboard/student/jobs/${job.id}`} className="w-full">
                      <Button className="w-full h-14 rounded-2xl font-black tracking-tight bg-muted/50 group-hover:bg-primary group-hover:text-primary-foreground group-hover:shadow-lg group-hover:shadow-primary/20 transition-all duration-500">
                        Analyze Opportunity
                        <ChevronRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                      </Button>
                    </Link>
                  </CardFooter>
                </Card>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
