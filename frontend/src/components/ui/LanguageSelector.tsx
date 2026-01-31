import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { changeLanguage, supportedLanguages, getCurrentLanguage } from '../../i18n';

interface LanguageSelectorProps {
  variant?: 'dropdown' | 'inline' | 'minimal';
  className?: string;
}

const LanguageSelector: React.FC<LanguageSelectorProps> = ({ 
  variant = 'dropdown',
  className = '' 
}) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = React.useState(false);
  const currentLang = getCurrentLanguage();

  const handleLanguageChange = (lng: 'es' | 'en') => {
    changeLanguage(lng);
    setIsOpen(false);
    // Forzar re-render
    window.location.reload();
  };

  if (variant === 'minimal') {
    return (
      <div className={`flex items-center gap-1 ${className}`}>
        {supportedLanguages.map((lang) => (
          <button
            key={lang.code}
            onClick={() => handleLanguageChange(lang.code as 'es' | 'en')}
            className={`px-2 py-1 text-sm rounded transition-colors ${
              currentLang === lang.code
                ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400 font-semibold'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
            title={lang.name}
          >
            {lang.flag}
          </button>
        ))}
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <Globe size={16} className="text-slate-400" />
        <select
          value={currentLang}
          onChange={(e) => handleLanguageChange(e.target.value as 'es' | 'en')}
          className="bg-transparent text-sm text-slate-600 dark:text-slate-300 border-none focus:ring-0 cursor-pointer"
        >
          {supportedLanguages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.flag} {lang.name}
            </option>
          ))}
        </select>
      </div>
    );
  }

  // Dropdown variant (default)
  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 text-sm text-current hover:bg-white/10 dark:hover:bg-slate-700 rounded-lg transition-colors"
        aria-label={t('common.selectLanguage')}
      >
        <Globe size={18} />
        <span className="hidden sm:inline">
          {supportedLanguages.find(l => l.code === currentLang)?.flag}{' '}
          {supportedLanguages.find(l => l.code === currentLang)?.name}
        </span>
        <span className="sm:hidden">
          {supportedLanguages.find(l => l.code === currentLang)?.flag}
        </span>
      </button>

      {isOpen && (
        <>
          {/* Overlay para cerrar */}
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
          />
          
          {/* Dropdown menu */}
          <div className="absolute right-0 mt-2 w-48 bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl rounded-xl shadow-2xl border border-white dark:border-slate-700 z-50 py-1.5 overflow-hidden">
            <div className="px-4 py-2 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              {t('common.selectLanguage')}
            </div>
            {supportedLanguages.map((lang) => (
              <button
                key={lang.code}
                onClick={() => handleLanguageChange(lang.code as 'es' | 'en')}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-all ${
                  currentLang === lang.code
                    ? 'bg-brand-50/50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-400 font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                }`}
              >
                <span className="text-xl">{lang.flag}</span>
                <span className="flex-1">{lang.name}</span>
                {currentLang === lang.code && (
                  <div className="w-1.5 h-1.5 rounded-full bg-brand-600 dark:bg-brand-400" />
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default LanguageSelector;
