'use client';

import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription } from './ui/Card';
import { UserRole } from '@/types';
import { GraduationCap, Building2, School, ShieldCheck, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

interface RoleSelectionProps {
  onSelect: (role: UserRole) => void;
}

export function RoleSelection({ onSelect }: RoleSelectionProps) {
  const roles: { id: UserRole; label: string; description: string; icon: any; color: string }[] = [
    {
      id: 'student',
      label: 'Student',
      description: 'Build your career profile and apply for top opportunities.',
      icon: GraduationCap,
      color: 'indigo'
    },
    {
      id: 'company',
      label: 'Company',
      description: 'Hire top talent and manage your recruitment pipeline.',
      icon: Building2,
      color: 'blue'
    },
    {
      id: 'college',
      label: 'College',
      description: 'Empower your students with campus placement tools.',
      icon: School,
      color: 'emerald'
    },
    {
      id: 'admin',
      label: 'Admin',
      description: 'Oversee platform operations and user management.',
      icon: ShieldCheck,
      color: 'amber'
    },
  ];

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 md:grid-cols-2 gap-6"
    >
      {roles.map((role) => (
        <motion.div key={role.id} variants={item}>
          <Card
            className="cursor-pointer group relative overflow-hidden border-2 border-slate-100 dark:border-slate-800 hover:border-indigo-600 dark:hover:border-indigo-500 transition-all duration-500 h-full flex flex-col justify-between"
            onClick={() => onSelect(role.id)}
          >
            <CardHeader className="p-8">
              <div className="flex items-start justify-between">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500 shadow-sm group-hover:shadow-indigo-200 dark:group-hover:shadow-indigo-900/40 group-hover:-translate-y-1">
                  <role.icon className="w-8 h-8" />
                </div>
                <ArrowRight className="w-6 h-6 text-slate-300 dark:text-slate-700 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:translate-x-1 transition-all" />
              </div>
              <div className="mt-6">
                <CardTitle className="text-xl font-black tracking-tight group-hover:text-indigo-600 transition-colors">{role.label}</CardTitle>
                <CardDescription className="mt-2 font-medium leading-relaxed group-hover:text-slate-600 dark:group-hover:text-slate-300">{role.description}</CardDescription>
              </div>
            </CardHeader>
            {/* Hover Background Accent */}
            <div className="absolute bottom-0 left-0 w-full h-1 bg-indigo-600 scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-500" />
          </Card>
        </motion.div>
      ))}
    </motion.div>
  );
}
