'use client';

import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { cn } from '@/components/ui/Button';

interface StatsCardProps {
  label: string;
  value: string | number;
  icon: any;
  trend?: string;
  trendType?: 'up' | 'down';
  color?: string;
}

export function StatsCard({ 
  label, 
  value, 
  icon: Icon, 
  trend, 
  trendType = 'up', 
  color = 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' 
}: StatsCardProps) {
  return (
    <Card className="hover:shadow-premium-hover hover:-translate-y-1 group transition-all duration-500 overflow-hidden relative border-none">
      <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 blur-3xl group-hover:bg-primary/10 transition-colors pointer-events-none" />
      
      <CardContent className="p-8">
        <div className="flex items-center justify-between mb-6">
          <div className={cn(
            "p-4 rounded-2xl transition-all duration-500 group-hover:scale-110 shadow-sm group-hover:shadow-md", 
            color
          )}>
            <Icon className="w-6 h-6 animate-float" />
          </div>
          {trend && (
            <div className={cn(
              "flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm",
              trendType === 'up' 
                ? "text-emerald-600 bg-emerald-500/10 border border-emerald-500/20" 
                : "text-error bg-error/10 border border-error/20"
            )}>
              <span>{trend}</span>
            </div>
          )}
        </div>
        
        <div className="space-y-1 relative z-10">
          <p className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em]">{label}</p>
          <div className="flex items-baseline space-x-2">
            <h3 className="text-3xl font-black text-foreground tracking-tighter">{value}</h3>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
