'use client';

import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useRouter, usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Briefcase, 
  Users, 
  Building2, 
  School, 
  LogOut, 
  Bell, 
  Search,
  Menu,
  X,
  FileText,
  BarChart,
  Layout,
  Database,
  User as UserIcon,
  ChevronRight,
  Sparkles,
  Calendar
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { motion, AnimatePresence } from 'framer-motion';

interface SidebarItem {
  label: string;
  href: string;
  icon: any;
  roles: string[];
}

const sidebarItems: SidebarItem[] = [
  { label: 'Overview', href: '/dashboard/admin', icon: LayoutDashboard, roles: ['admin'] },
  { label: 'Overview', href: '/dashboard/company', icon: LayoutDashboard, roles: ['company'] },
  { label: 'Overview', href: '/dashboard/college', icon: LayoutDashboard, roles: ['college'] },
  { label: 'Overview', href: '/dashboard/student', icon: LayoutDashboard, roles: ['student'] },
  
  { label: 'Manage Jobs', href: '/dashboard/admin/jobs', icon: Briefcase, roles: ['admin'] },
  { label: 'Companies', href: '/dashboard/admin/companies', icon: Building2, roles: ['admin'] },
  { label: 'Colleges', href: '/dashboard/admin/colleges', icon: School, roles: ['admin'] },
  { label: 'Interviews', href: '/dashboard/admin/interviews', icon: Calendar, roles: ['admin'] },
  
  { label: 'My Jobs', href: '/dashboard/company/jobs', icon: Briefcase, roles: ['company'] },
  { label: 'Assessments', href: '/dashboard/company/assessment', icon: FileText, roles: ['company'] },
  { label: 'Interviews', href: '/dashboard/company/interviews', icon: Calendar, roles: ['company'] },
  { label: 'Results Export', href: '/dashboard/company/assessment/results', icon: BarChart, roles: ['company'] },
  
  { label: 'Students', href: '/dashboard/college/students', icon: Users, roles: ['college'] },
  { label: 'Job Board', href: '/dashboard/college/jobs', icon: Briefcase, roles: ['college'] },
  { label: 'Interviews', href: '/dashboard/college/interviews', icon: Calendar, roles: ['college'] },
  
  { label: 'Jobs', href: '/dashboard/student/jobs', icon: Briefcase, roles: ['student'] },
  { label: 'Applications', href: '/dashboard/student/applications', icon: Users, roles: ['student'] },
  { label: 'My Assessments', href: '/dashboard/student/assessments', icon: FileText, roles: ['student'] },
  { label: 'Interviews', href: '/dashboard/student/interviews', icon: Calendar, roles: ['student'] },
  { label: 'My Profile', href: '/dashboard/student/profile', icon: UserIcon, roles: ['student'] },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close profile menu on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.profile-menu-container')) {
        setIsProfileMenuOpen(false);
      }
    };

    if (isProfileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isProfileMenuOpen]);

  if (!user) return null;

  const filteredSidebarItems = sidebarItems.filter(item => item.roles.includes(user.role));

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex transition-colors duration-500 font-sans selection:bg-indigo-500/30">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-md z-[60] md:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 w-80 bg-card/80 dark:bg-card/40 backdrop-blur-2xl border-r border-border/50 z-[70] transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] md:relative md:translate-x-0",
        isSidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
      )}>
        <div className="h-full flex flex-col relative overflow-hidden">
          {/* Subtle gradient background for sidebar */}
          <div className="absolute top-0 -left-20 w-60 h-60 bg-indigo-500/5 blur-[100px] pointer-events-none" />
          <div className="absolute bottom-0 -right-20 w-60 h-60 bg-blue-500/5 blur-[100px] pointer-events-none" />

          {/* Logo */}
          <div className="h-24 flex items-center px-10">
            <Link href="/" className="flex items-center space-x-4 group">
              <div className="relative">
                <div className="absolute -inset-1 bg-gradient-to-tr from-indigo-600 to-violet-600 rounded-2xl blur opacity-25 group-hover:opacity-50 transition-opacity" />
                <div className="relative bg-indigo-600 p-2.5 rounded-2xl shadow-xl shadow-indigo-500/20 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                  <Sparkles className="w-5 h-5 text-white animate-pulse" />
                </div>
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-black text-foreground tracking-tighter uppercase leading-none">UPSCALE</span>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.3em] mt-1">Platform</span>
              </div>
            </Link>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-6 py-8 space-y-2 overflow-y-auto custom-scrollbar relative">
            <div className="px-4 mb-6">
              <p className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-[0.25em]">Dashboard</p>
            </div>
            
            {filteredSidebarItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link 
                  key={item.href} 
                  href={item.href}
                  className={cn(
                    "group flex items-center justify-between px-4 py-3.5 rounded-2xl text-sm font-bold transition-all duration-500 relative overflow-hidden",
                    isActive 
                      ? "bg-primary text-primary-foreground shadow-premium shadow-indigo-500/20" 
                      : "text-muted-foreground hover:bg-muted/50 hover:text-primary"
                  )}
                >
                  <div className="flex items-center space-x-3.5 relative z-10">
                    <div className={cn(
                      "p-1.5 rounded-lg transition-all duration-500",
                      isActive ? "bg-white/20" : "bg-transparent group-hover:bg-primary/10"
                    )}>
                      <item.icon className={cn("w-5 h-5 transition-transform duration-500 group-hover:scale-110", isActive ? "text-white" : "text-muted-foreground group-hover:text-primary")} />
                    </div>
                    <span className="tracking-tight">{item.label}</span>
                  </div>
                  
                  {isActive ? (
                    <motion.div layoutId="active-pill" className="relative z-10">
                      <ChevronRight className="w-4 h-4 opacity-50" />
                    </motion.div>
                  ) : (
                    <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-40 transition-all group-hover:translate-x-1" />
                  )}
                  
                  {isActive && (
                    <motion.div 
                      className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-violet-600"
                      layoutId="active-bg"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Background abstract elements */}
        <div className="absolute top-[-10%] left-[10%] w-[40%] h-[40%] bg-indigo-500/5 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[10%] w-[40%] h-[40%] bg-blue-500/5 blur-[120px] rounded-full pointer-events-none" />

        {/* Header */}
        <header className={cn(
          "h-24 flex items-center justify-between px-8 md:px-12 sticky top-0 z-[40] transition-all duration-500",
          scrolled ? "bg-background/80 backdrop-blur-xl border-b border-border/50 shadow-sm" : "bg-transparent"
        )}>
          <div className="flex items-center space-x-6">
            <button 
              className="p-3 text-muted-foreground hover:bg-white dark:hover:bg-slate-800 rounded-2xl shadow-premium md:hidden border border-border/50 transition-all hover:scale-105 active:scale-95"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden md:flex items-center space-x-3 text-sm font-bold">
              <div className="flex items-center space-x-2 text-muted-foreground/60">
                <span className="hover:text-primary transition-colors cursor-pointer capitalize">{user?.role}</span>
                <ChevronRight className="w-4 h-4" />
              </div>
              <span className="text-foreground capitalize text-base tracking-tight">{pathname.split('/').pop()?.replace(/-/g, ' ')}</span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="relative hidden lg:block w-96 group">
              <div className="absolute inset-0 bg-indigo-500/5 rounded-2xl blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity" />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors z-10" />
              <input 
                type="text" 
                placeholder="Search anything..." 
                className="w-full bg-muted/40 dark:bg-slate-900/40 border border-transparent group-hover:border-border/50 group-focus-within:border-primary/30 rounded-2xl py-3 pl-12 pr-4 text-sm font-bold focus:ring-4 focus:ring-primary/5 focus:bg-background transition-all placeholder:text-muted-foreground/50 z-0"
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-md bg-muted text-[10px] font-bold text-muted-foreground border border-border/50 hidden group-focus-within:block animate-in fade-in zoom-in-75 duration-300">
                ⌘K
              </div>
            </div>
            
            <button className="p-3 text-muted-foreground hover:text-primary hover:bg-background rounded-2xl relative border border-transparent hover:border-border/50 transition-all shadow-sm hover:shadow-premium group">
              <Bell className="w-5 h-5 group-hover:animate-shake" />
              <span className="absolute top-3 right-3 w-2.5 h-2.5 bg-indigo-500 rounded-full ring-4 ring-background animate-pulse" />
            </button>
            
            <div className="h-10 w-[1px] bg-border mx-2 hidden sm:block opacity-50" />
            
            <ThemeToggle />
            
            <div className="relative profile-menu-container">
              <div 
                className="flex items-center space-x-4 pl-3 group cursor-pointer"
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              >
                <div className="hidden lg:block text-right">
                  <p className="text-sm font-black text-foreground tracking-tight leading-none mb-1 group-hover:text-primary transition-colors">{user?.full_name}</p>
                  <div className="flex items-center justify-end space-x-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Active Now</p>
                  </div>
                </div>
                <div className="relative">
                  <div className="absolute -inset-1 bg-gradient-to-tr from-indigo-600 to-violet-600 rounded-2xl blur-sm opacity-20 group-hover:opacity-40 transition-opacity" />
                  <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center font-black text-base shadow-xl shadow-indigo-500/20 group-hover:scale-105 group-hover:rotate-3 transition-all duration-500 border border-white/20">
                    {user?.full_name?.charAt(0)}
                  </div>
                </div>
              </div>

              <AnimatePresence>
                {isProfileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                    className="absolute right-0 mt-4 w-64 bg-card/80 dark:bg-slate-900/90 backdrop-blur-2xl border border-border/50 rounded-3xl shadow-2xl overflow-hidden z-50 p-2"
                  >
                    <div className="p-4 border-b border-border/50 lg:hidden">
                      <p className="text-sm font-black text-foreground truncate tracking-tight">{user?.full_name}</p>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">{user?.role}</p>
                    </div>
                    
                    <div className="p-1">
                      <button 
                        className="w-full flex items-center px-4 py-3 rounded-2xl text-sm font-bold text-rose-500 hover:bg-rose-500/10 transition-all duration-300"
                        onClick={handleLogout}
                      >
                        <div className="w-8 h-8 rounded-lg bg-rose-500/10 flex items-center justify-center mr-3">
                          <LogOut className="w-4 h-4" />
                        </div>
                        Sign Out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-8 md:p-12 custom-scrollbar relative z-10">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.7, ease: [0.23, 1, 0.32, 1] }}
            className="max-w-[1600px] mx-auto"
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
