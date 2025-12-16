import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import es from './locales/es.json';
import en from './locales/en.json';

const resources = {
  es: { translation: es },
  en: { translation: en },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'es',
    supportedLngs: ['es', 'en'],
    debug: import.meta.env.DEV,
    
    interpolation: {
      escapeValue: false, // React ya escapa por defecto
    },
    
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      lookupLocalStorage: 'i18nextLng',
      caches: ['localStorage'],
    },
  });

export default i18n;

// Función helper para cambiar idioma
export const changeLanguage = (lng: 'es' | 'en') => {
  i18n.changeLanguage(lng);
  localStorage.setItem('i18nextLng', lng);
};

// Función para obtener el idioma actual
export const getCurrentLanguage = (): 'es' | 'en' => {
  return (i18n.language || 'es') as 'es' | 'en';
};

// Lista de idiomas soportados
export const supportedLanguages = [
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'en', name: 'English', flag: '🇺🇸' },
];
