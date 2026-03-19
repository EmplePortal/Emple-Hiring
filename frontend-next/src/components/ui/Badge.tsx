import * as React from "react"
import { cn } from "./Button"

export function Badge({ 
  className, 
  variant = 'default', 
  children, 
  ...props 
}: React.HTMLAttributes<HTMLDivElement> & { 
  variant?: 'default' | 'success' | 'warning' | 'error' | 'outline' | 'secondary' | 'indigo' | 'glass'
}) {
  const variants = {
    default: 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400 border-indigo-100 dark:border-indigo-800',
    indigo: 'bg-indigo-600 text-white border-transparent shadow-[0_2px_10px_rgba(79,70,229,0.2)]',
    secondary: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-transparent',
    success: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800',
    warning: 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-100 dark:border-amber-800',
    error: 'bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-400 border-rose-100 dark:border-rose-800',
    outline: 'bg-transparent text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700',
    glass: 'glass text-indigo-700 dark:text-indigo-300 border-white/20',
  };

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-0.5 text-[10px] font-black uppercase tracking-widest transition-all",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
