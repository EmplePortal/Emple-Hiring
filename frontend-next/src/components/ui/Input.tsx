import * as React from "react"
import { cn } from "./Button"
import { XCircle } from "lucide-react"

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  label?: string;
  icon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, label, error, icon, ...props }, ref) => {
    return (
      <div className="w-full space-y-2">
        {label && (
          <label className="text-[11px] font-black text-muted-foreground/60 uppercase tracking-[0.2em] px-1 block">
            {label}
          </label>
        )}
        <div className="relative group/input">
          <div className="absolute inset-0 bg-primary/5 rounded-2xl blur-xl opacity-0 group-focus-within/input:opacity-100 transition-opacity duration-500" />
          
          {icon && (
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/50 group-focus-within/input:text-primary transition-all duration-300 z-10">
              {icon}
            </div>
          )}
          
          <input
            type={type}
            className={cn(
              "flex h-13 w-full rounded-2xl border border-border/50 bg-muted/30 dark:bg-slate-900/30 px-4 py-2 text-sm font-bold tracking-tight transition-all duration-300 focus:bg-background focus:border-primary/50 focus:ring-4 focus:ring-primary/5 outline-none disabled:cursor-not-allowed disabled:opacity-50 text-foreground placeholder:text-muted-foreground/30 relative z-0",
              icon && "pl-12",
              error ? "border-error/50 focus:border-error focus:ring-error/10" : "hover:border-border group-hover/input:bg-muted/50",
              className
            )}
            ref={ref}
            {...props}
          />
          
          {error && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-error">
              <XCircle className="w-4 h-4" />
            </div>
          )}
        </div>
        {error && (
          <p className="text-[10px] font-bold text-error px-1 animate-in fade-in slide-in-from-top-1 tracking-tight">
            {error}
          </p>
        )}
      </div>
    )
  }
)
Input.displayName = "Input"
