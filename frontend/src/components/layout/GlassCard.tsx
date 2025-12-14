import React from 'react';

export const GlassCard: React.FC<{ className?: string; children: React.ReactNode }> = ({
  className = '',
  children,
}) => {
  return (
    <div 
      className={`
        bg-white/80 dark:bg-slate-900/80 
        backdrop-blur-xl 
        border border-slate-200/50 dark:border-slate-700/50 
        rounded-xl sm:rounded-2xl 
        shadow-lg sm:shadow-xl 
        p-4 sm:p-6 md:p-8 
        transition-all duration-200
        ${className}
      `}
    >
      {children}
    </div>
  );
};
