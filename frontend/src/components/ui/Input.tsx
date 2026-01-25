import React, { forwardRef } from 'react';

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
  helperText?: string;
  rightElement?: React.ReactNode;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, className = '', rightElement, ...rest }, ref) => {
    return (
      <label className="flex flex-col gap-1.5 text-sm">
        {label && <span className="text-slate-700 dark:text-slate-300 font-medium text-xs sm:text-sm">{label}</span>}
        <div className="relative">
          <input
            ref={ref}
            className={`w-full rounded-xl border ${
              error
                ? 'border-red-500 focus:ring-red-500'
                : 'border-slate-300 dark:border-slate-700/50 focus:ring-brand-500'
            } bg-white dark:bg-slate-900/50 px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base text-slate-900 dark:text-slate-50 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 transition-all duration-300 disabled:bg-slate-50 dark:disabled:bg-slate-900 disabled:cursor-not-allowed ${className}`}
            {...rest}
          />
          {rightElement && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
              {rightElement}
            </div>
          )}
        </div>
        {error && <span className="text-xs text-red-500 flex items-center gap-1"><span>⚠️</span>{error}</span>}
        {helperText && !error && <span className="text-xs text-slate-500">{helperText}</span>}
      </label>
    );
  }
);

Input.displayName = 'Input';
