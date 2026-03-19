'use client';

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { api } from '@/services/api';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { RoleSelection } from '@/components/RoleSelection';
import { UserRole } from '@/types';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { getErrorMessage } from '@/utils/error';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Mail, Lock, ArrowLeft, ArrowRight, Sparkles, ShieldCheck, ChevronRight } from 'lucide-react';
import { cn } from '@/components/ui/Button';

export default function RegisterPage() {
  const [role, setRole] = useState<UserRole | null>(null);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    full_name: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role) return;

    setLoading(true);
    setError('');

    try {
      await api.post('/auth/register/', {
        ...formData,
        role: role,
      });
      router.push('/login');
    } catch (err: any) {
      setError(getErrorMessage(err) || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6 transition-colors duration-500 relative overflow-hidden selection:bg-primary/30">
      {/* Dynamic Background */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/10 rounded-full blur-[120px] animate-pulse-slow" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-emerald-500/10 rounded-full blur-[120px] animate-pulse-slow" />
        <div className="absolute top-[20%] left-[10%] w-[30%] h-[30%] bg-blue-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="absolute top-10 right-10 z-50">
        <ThemeToggle />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
        className={cn("w-full relative z-10 transition-all duration-700", role ? "max-w-[520px]" : "max-w-5xl")}
      >
        <div className="text-center mb-12">
          <motion.div 
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.3, type: 'spring', stiffness: 200, damping: 15 }}
            className="inline-flex items-center justify-center w-20 h-20 bg-indigo-600 rounded-[2.5rem] shadow-2xl shadow-indigo-500/30 mb-8 relative group"
          >
            <div className="absolute inset-0 bg-white/20 rounded-[2.5rem] scale-0 group-hover:scale-100 transition-transform duration-500" />
            <Sparkles className="w-10 h-10 text-white relative z-10 animate-float" />
          </motion.div>
          <h1 className="text-5xl font-black text-foreground tracking-tighter mb-3 uppercase italic leading-none">Join Upscale</h1>
          <p className="text-muted-foreground font-bold tracking-tight text-lg">
            {role ? `Complete your ${role} registration` : 'Select your professional role to begin'}
          </p>
        </div>

        <Card className="border-none shadow-premium bg-card/60 backdrop-blur-3xl rounded-[3rem] overflow-hidden p-1 border border-white/20 dark:border-white/5">
          <AnimatePresence mode="wait">
            {!role ? (
              <motion.div
                key="role-selection"
                initial={{ opacity: 0, x: -30, filter: 'blur(10px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, x: 30, filter: 'blur(10px)' }}
                transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
              >
                <CardContent className="p-12">
                  <RoleSelection onSelect={(selectedRole) => setRole(selectedRole)} />
                  <div className="mt-12 pt-8 border-t border-border/50 text-center">
                    <p className="text-sm font-bold text-muted-foreground tracking-tight">
                      Already have an account?{' '}
                      <Link href="/login" className="text-primary font-black hover:text-indigo-700 transition-colors ml-1 inline-flex items-center">
                        Login here
                        <ChevronRight className="w-4 h-4 ml-0.5" />
                      </Link>
                    </p>
                  </div>
                </CardContent>
              </motion.div>
            ) : (
              <motion.div
                key="register-form"
                initial={{ opacity: 0, x: 30, filter: 'blur(10px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, x: -30, filter: 'blur(10px)' }}
                transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
              >
                <form onSubmit={handleRegister}>
                  <CardContent className="p-10 space-y-8">
                    <div className="space-y-6">
                      <Input
                        label="Full Legal Name"
                        placeholder="John Doe"
                        icon={<User className="w-5 h-5" />}
                        value={formData.full_name}
                        onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                        required
                      />
                      <Input
                        label="Professional Email"
                        type="email"
                        placeholder="name@example.com"
                        icon={<Mail className="w-5 h-5" />}
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        required
                      />
                      <Input
                        label="Secure Password"
                        type="password"
                        placeholder="••••••••"
                        icon={<Lock className="w-5 h-5" />}
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        required
                      />
                    </div>

                    <AnimatePresence mode="wait">
                      {error && (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.9, y: -10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.9, y: -10 }}
                          className="p-4 bg-error/10 border border-error/20 rounded-2xl flex items-center space-x-3"
                        >
                          <div className="w-8 h-8 rounded-xl bg-error/20 flex items-center justify-center shrink-0">
                            <ShieldCheck className="w-5 h-5 text-error" />
                          </div>
                          <p className="text-xs font-black text-error tracking-tight">{error}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="flex flex-col space-y-4 pt-2">
                      <Button 
                        type="submit" 
                        className="w-full h-16 text-lg rounded-2xl shadow-xl shadow-indigo-500/20 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 transition-all duration-500 font-black tracking-tight" 
                        loading={loading}
                      >
                        Launch My Profile
                        {!loading && <ArrowRight className="w-5 h-5 ml-2" />}
                      </Button>
                      <Button
                        variant="ghost"
                        className="w-full h-12 text-xs font-black text-muted-foreground uppercase tracking-[0.2em] hover:text-primary transition-all group"
                        type="button"
                        onClick={() => setRole(null)}
                        disabled={loading}
                      >
                        <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
                        Change Selected Role
                      </Button>
                    </div>
                  </CardContent>
                  
                  <CardFooter className="bg-muted/30 p-8 border-t border-border/50 flex flex-col items-center">
                    <p className="text-sm font-bold text-muted-foreground tracking-tight">
                      Already part of Upscale?{' '}
                      <Link href="/login" className="text-primary font-black hover:text-indigo-700 transition-colors ml-1 inline-flex items-center">
                        Sign In Now
                        <ChevronRight className="w-4 h-4 ml-0.5" />
                      </Link>
                    </p>
                  </CardFooter>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="text-center mt-12 flex flex-col items-center space-y-4"
        >
          <div className="h-[1px] w-12 bg-border/50" />
          <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.4em]">
            &copy; 2026 UPSCALE TECH
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}
