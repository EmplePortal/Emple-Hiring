'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { interviewService } from '@/services/interviewService';
import { Interview } from '@/types/interview';
import { Briefcase, Users, CheckCircle, Clock, Calendar, ChevronRight, TrendingUp, Building2, Video, ExternalLink, Sparkles, Info } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';

interface Application {
  id: number;
  job: {
    id: number;
    title: string;
    company_name: string;
  };
  status: string;
  created_at: string;
}

export default function StudentDashboard() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [upcomingInterview, setUpcomingInterview] = useState<Interview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isJoinable = (interview: Interview) => {
    const now = new Date();
    const scheduledTime = new Date(interview.scheduled_at);
    const timeDiff = scheduledTime.getTime() - now.getTime();
    const minutesUntil = timeDiff / (1000 * 60);
    return interview.status === 'scheduled' && minutesUntil <= 15 && minutesUntil >= -(interview.duration_minutes || 0);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [applicationsResponse, interviewsData] = await Promise.allSettled([
          api.get('/student/applications/'),
          interviewService.getInterviews('scheduled'),
        ]);

        if (applicationsResponse.status === 'fulfilled') {
          setApplications(applicationsResponse.value.data);
        } else {
          console.error('Failed to fetch applications:', applicationsResponse.reason);
          const msg = applicationsResponse.reason.response?.data?.detail || applicationsResponse.reason.message;
          if (msg === 'Network Error') {
            setError('Could not connect to the server. Please ensure the backend is running.');
          } else {
            setError(`Failed to load applications: ${msg}`);
          }
        }

        if (interviewsData.status === 'fulfilled') {
          const interviews = interviewsData.value;
          const now = new Date();
          const nextInterview = interviews
            .filter((i) => new Date(i.scheduled_at) >= now)
            .sort(
              (a, b) =>
                new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime()
            )[0];

          setUpcomingInterview(nextInterview || null);
        } else {
          console.error('Failed to fetch interviews:', interviewsData.reason);
        }
      } catch (err: any) {
        console.error('Unexpected error in fetchData:', err);
        setError(err.message || 'An unexpected error occurred');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-10">
          <div className="flex justify-between items-center">
            <div className="space-y-3">
              <div className="h-10 bg-muted rounded-2xl w-64" />
              <div className="h-4 bg-muted rounded-lg w-96" />
            </div>
            <div className="h-12 bg-muted rounded-2xl w-40" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-40 bg-muted rounded-[2rem]" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 h-[500px] bg-muted rounded-[3rem]" />
            <div className="space-y-8">
              <div className="h-64 bg-muted rounded-[2.5rem]" />
              <div className="h-64 bg-muted rounded-[2.5rem]" />
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-12 pb-12">
        {error && (
          <div className="p-6 rounded-[2rem] bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-800/50 flex flex-col items-center text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-white dark:bg-gray-800 flex items-center justify-center text-red-500 shadow-xl">
              <Info className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl font-black text-gray-900 dark:text-white">Connection Issue</h3>
              <p className="text-sm text-gray-500 font-medium max-w-md">{error}</p>
            </div>
            <Button onClick={() => window.location.reload()} className="rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold px-8">
              Try Again
            </Button>
          </div>
        )}

        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div className="space-y-2">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] font-black uppercase tracking-widest border border-indigo-500/20"
            >
              <Sparkles className="w-3 h-3" />
              <span>Student Overview</span>
            </motion.div>
            <h1 className="text-5xl font-black text-foreground tracking-tighter leading-none">Welcome Back.</h1>
            <p className="text-muted-foreground font-bold tracking-tight text-lg">Track your career progress and explore new horizons.</p>
          </div>
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Link href="/dashboard/student/jobs">
              <Button className="h-16 px-8 rounded-2xl shadow-xl shadow-indigo-500/20 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 transition-all duration-500 font-black tracking-tight group">
                <Briefcase className="w-5 h-5 mr-3 group-hover:scale-110 transition-transform" />
                Explore New Roles
                <ChevronRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </motion.div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <StatsCard 
            label="Applications Sent" 
            value={applications.length} 
            icon={Briefcase} 
            trend="+2 this week"
            color="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
          />
          <StatsCard 
            label="In Review" 
            value={applications.filter(a => a.status === 'shortlisted').length} 
            icon={Clock} 
            trend="Active now"
            color="bg-amber-500/10 text-amber-600 dark:text-amber-400"
          />
          <StatsCard 
            label="Success Rate" 
            value="92%" 
            icon={TrendingUp} 
            trend="Top 5%"
            color="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Recent Applications */}
          <Card className="lg:col-span-2 border-none shadow-premium bg-card/40 backdrop-blur-xl rounded-[3rem] overflow-hidden group">
            <CardHeader className="p-10 pb-6 flex flex-row items-center justify-between border-b border-border/50">
              <div className="space-y-1">
                <CardTitle className="text-2xl font-black tracking-tighter">My Journey</CardTitle>
                <CardDescription className="font-bold">Recent applications and their progress.</CardDescription>
              </div>
              <Link href="/dashboard/student/applications">
                <Button variant="ghost" size="sm" className="text-primary font-black uppercase tracking-widest text-[10px] hover:bg-primary/5 rounded-xl px-4">
                  View Full History
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="p-10 pt-8">
              {applications.length === 0 ? (
                <div className="py-24 text-center space-y-6">
                  <div className="relative inline-block">
                    <div className="absolute inset-0 bg-indigo-500/20 blur-2xl rounded-full" />
                    <div className="relative w-24 h-24 bg-muted/50 rounded-[2rem] flex items-center justify-center mx-auto text-muted-foreground/30 border border-border/50">
                      <Briefcase className="w-12 h-12" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-2xl font-black text-foreground tracking-tight">No applications yet</h3>
                    <p className="text-muted-foreground font-bold max-w-sm mx-auto">Start your professional journey today by exploring top-tier opportunities.</p>
                  </div>
                  <Link href="/dashboard/student/jobs" className="inline-block pt-4">
                    <Button variant="outline" className="rounded-2xl h-14 px-8 border-2 font-black tracking-tight hover:bg-muted transition-all">
                      Browse Opportunities
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-5">
                  {applications.slice(0, 5).map((app, index) => (
                    <motion.div 
                      key={app.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="p-5 rounded-[2rem] bg-muted/30 border border-border/30 hover:border-primary/50 hover:bg-muted/50 transition-all duration-500 group/item relative overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-primary/0 to-primary/5 opacity-0 group-hover/item:opacity-100 transition-opacity" />
                      <div className="flex items-center justify-between relative z-10">
                        <div className="flex items-center space-x-5">
                          <div className="w-14 h-14 rounded-2xl bg-card border border-border/50 shadow-sm flex items-center justify-center text-primary group-hover/item:scale-110 transition-transform duration-500">
                            <Building2 className="w-7 h-7" />
                          </div>
                          <div className="space-y-0.5">
                            <p className="text-lg font-black text-foreground tracking-tight group-hover/item:text-primary transition-colors">{app.job.title}</p>
                            <p className="text-sm font-bold text-muted-foreground">{app.job.company_name}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-6">
                          <Badge variant={
                            app.status === 'applied' ? 'default' :
                            app.status === 'shortlisted' ? 'warning' :
                            app.status === 'offered' ? 'success' : 'outline'
                          } className="h-8 px-4 text-[10px] font-black uppercase tracking-widest rounded-xl">
                            {app.status}
                          </Badge>
                          <Link href={`/dashboard/student/jobs/${app.job.id}`}>
                            <Button variant="ghost" size="icon" className="w-10 h-10 rounded-xl hover:bg-primary/10 hover:text-primary transition-all">
                              <ChevronRight className="w-6 h-6" />
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Side Content */}
          <div className="space-y-10">
            {/* Next Interview Card */}
            <Card className="border-none shadow-premium bg-card/40 backdrop-blur-xl rounded-[2.5rem] overflow-hidden relative group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 blur-3xl pointer-events-none" />
              <CardHeader className="p-8 pb-4">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Next Step</p>
                  <Badge variant={upcomingInterview ? 'success' : 'outline'} className="rounded-lg h-6 px-2 text-[9px] font-black uppercase">
                    {upcomingInterview ? 'Confirmed' : 'None'}
                  </Badge>
                </div>
                <CardTitle className="text-xl font-black tracking-tight">Interview Session</CardTitle>
                <CardDescription className="font-bold text-xs">
                  {upcomingInterview
                    ? 'Preparation is key to your success.'
                    : 'Awaiting scheduling from recruiters.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-8 pt-4 space-y-6">
                {upcomingInterview ? (
                  <div className="space-y-5">
                    <div className="p-5 rounded-2xl bg-muted/40 border border-border/50 space-y-3">
                      <div className="flex items-center space-x-4 text-sm font-bold text-foreground">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          <Calendar className="w-4 h-4" />
                        </div>
                        <span>
                          {new Date(upcomingInterview.scheduled_at).toLocaleString('en-US', {
                            weekday: 'short', month: 'short', day: 'numeric',
                            hour: '2-digit', minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div className="flex items-center space-x-4 text-sm font-bold text-foreground">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          <Video className="w-4 h-4" />
                        </div>
                        <span className="capitalize">{upcomingInterview.mode?.replace('_', ' ')} Session</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-10 text-center space-y-4 rounded-3xl bg-muted/20 border border-dashed border-border">
                    <Clock className="w-10 h-10 text-muted-foreground/20 mx-auto" />
                    <p className="text-xs font-bold text-muted-foreground/60 leading-relaxed uppercase tracking-widest">
                      No sessions<br/>planned currently
                    </p>
                  </div>
                )}
              </CardContent>
              <CardFooter className="p-8 pt-0">
                {upcomingInterview && upcomingInterview.meeting_link && isJoinable(upcomingInterview) ? (
                  <a href={upcomingInterview.meeting_link} target="_blank" rel="noopener noreferrer" className="w-full">
                    <Button className="w-full h-14 rounded-2xl font-black bg-emerald-600 hover:bg-emerald-700 shadow-xl shadow-emerald-500/20 group transition-all">
                      <Video className="w-5 h-5 mr-2 animate-pulse" />
                      Enter Meeting Room
                      <ExternalLink className="w-4 h-4 ml-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </Button>
                  </a>
                ) : (
                  <Link href="/dashboard/student/interviews" className="w-full">
                    <Button variant="outline" className="w-full h-14 rounded-2xl font-black border-2 hover:bg-muted transition-all">
                      Manage All Interviews
                    </Button>
                  </Link>
                )}
              </CardFooter>
            </Card>

            {/* Profile Completion Card */}
            <Card className="bg-gradient-to-br from-indigo-600 to-violet-700 text-white overflow-hidden relative rounded-[2.5rem] shadow-2xl shadow-indigo-500/30 border-none group">
              <div className="absolute top-0 right-0 p-8 opacity-10 scale-150 group-hover:rotate-12 transition-transform duration-700">
                <Sparkles className="w-24 h-24" />
              </div>
              <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-white/10 blur-3xl rounded-full" />
              
              <CardHeader className="p-8 pb-4 relative z-10">
                <CardTitle className="text-white text-2xl font-black tracking-tighter">Elite Profile</CardTitle>
                <CardDescription className="text-indigo-100 font-bold">Your visibility is at 85%.</CardDescription>
              </CardHeader>
              <CardContent className="p-8 pt-4 relative z-10">
                <div className="space-y-4">
                  <div className="w-full h-3 bg-white/20 rounded-full overflow-hidden p-0.5 border border-white/10">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: '85%' }}
                      transition={{ duration: 1.5, ease: "easeOut" }}
                      className="h-full bg-white rounded-full shadow-[0_0_15px_rgba(255,255,255,0.5)]" 
                    />
                  </div>
                  <Link href="/dashboard/student/profile">
                    <Button className="mt-4 w-full h-14 bg-white text-indigo-600 hover:bg-white/90 border-none font-black tracking-tight rounded-2xl shadow-xl transition-all active:scale-95">
                      Boost My Visibility
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Recommended Card */}
            <Card className="border-none shadow-premium bg-card/40 backdrop-blur-xl rounded-[2.5rem] overflow-hidden group">
              <CardHeader className="p-8 pb-2">
                <CardTitle className="text-lg font-black tracking-tight">Priority Actions</CardTitle>
              </CardHeader>
              <CardContent className="p-8 pt-4 space-y-4">
                {[
                  { label: "Refine Resume", desc: "Add your latest project details" },
                  { label: "Skill Verification", desc: "Verify your Python expertise" },
                  { label: "Portfolio Link", desc: "Connect your GitHub account" }
                ].map((action, i) => (
                  <div key={i} className="flex items-start space-x-4 p-3 rounded-2xl hover:bg-muted/50 transition-colors cursor-pointer group/action">
                    <div className="w-2.5 h-2.5 rounded-full bg-indigo-600 mt-1.5 shadow-[0_0_10px_rgba(79,70,229,0.5)] group-hover/action:scale-125 transition-transform" />
                    <div>
                      <p className="text-sm font-black text-foreground leading-none mb-1">{action.label}</p>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{action.desc}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
