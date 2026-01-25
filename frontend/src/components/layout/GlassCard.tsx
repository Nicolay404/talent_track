import React from 'react';

export const GlassCard: React.FC<{ className?: string; children: React.ReactNode }> = ({
  className = '',
  children,
}) => {
  return (
    <div 
      className={`
        bg-white/10 dark:bg-slate-900/40 
        backdrop-blur-md 
        border border-white/20 dark:border-white/10 
        rounded-2xl sm:rounded-3xl 
        shadow-[0_8px_32px_0_rgba(0,0,0,0.3)]
        p-6 sm:p-10 
        transition-all duration-500
        ${className}
      `}
    >
      {children}
    </div>
  );
};
