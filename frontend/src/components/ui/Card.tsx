import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  action?: React.ReactNode;
  onClick?: () => void;
}

const Card: React.FC<CardProps> = ({ children, className = '', title, action, onClick }) => {
  return (
    <div
      onClick={onClick}
      className={`bg-white dark:bg-slate-900 rounded-lg sm:rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 transition-shadow hover:shadow-md ${className}`}
    >
      {(title || action) && (
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-100 dark:border-slate-800">
          {title && (
            <h3 className="font-semibold text-base sm:text-lg text-slate-800 dark:text-slate-100 truncate">
              {title}
            </h3>
          )}
          {action && <div className="flex-shrink-0 ml-2">{action}</div>}
        </div>
      )}
      <div className={title || action ? 'p-4 sm:p-6' : 'p-4 sm:p-6'}>{children}</div>
    </div>
  );
};

export default Card;
