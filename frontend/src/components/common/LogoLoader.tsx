import React from 'react';

const LogoLoader: React.FC = () => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900 bg-opacity-90 backdrop-blur-sm">
      <div className="relative flex flex-col items-center">
        {/* Logo Container with Pulse Effect */}
        <div className="relative mb-6">
          <div className="absolute inset-0 rounded-full bg-brand-600 blur-xl opacity-30 animate-pulse"></div>
          <img 
            src="/src/assets/talentrack_small.svg" 
            alt="Talent Track Logo" 
            className="h-20 w-20 relative z-10 animate-bounce"
          />
        </div>
        
        {/* Loading Spinner */}
        <div className="w-48 h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div className="h-full bg-brand-600 rounded-full animate-progress-loading"></div>
        </div>
        
        <p className="mt-4 text-slate-300 font-medium tracking-widest text-sm uppercase animate-pulse">
          Cargando...
        </p>
      </div>
      
      <style>{`
        @keyframes progress-loading {
          0% { width: 0%; transform: translateX(-100%); }
          50% { width: 100%; transform: translateX(0); }
          100% { width: 0%; transform: translateX(100%); }
        }
        .animate-progress-loading {
          animation: progress-loading 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

export default LogoLoader;
