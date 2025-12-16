import React, { useState } from 'react';
import { Bell, Moon, Sun, Search, Menu } from 'lucide-react';
import { User } from '../../types';
import LanguageSelector from '../ui/LanguageSelector';

interface PropiedadesHeader {
  usuario: User;
  modoOscuro: boolean;
  alternarTema: () => void;
  alClicMenuMovil: () => void;
  alClicPerfil: () => void;
}

const Header: React.FC<PropiedadesHeader> = ({
  usuario,
  modoOscuro,
  alternarTema,
  alClicMenuMovil,
  alClicPerfil,
}) => {
  const [consultaBusqueda, establecerConsultaBusqueda] = useState('');

  return (
    <header className="h-14 sm:h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-20 px-3 sm:px-4 md:px-8 flex items-center justify-between">
      {/* Left side */}
      <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
        <button
          onClick={alClicMenuMovil}
          className="md:hidden p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors active:scale-95"
          aria-label="Abrir menú"
        >
          <Menu size={20} />
        </button>
        
        {/* Búsqueda desktop */}
        <div className="hidden md:flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-lg w-64 lg:w-80">
          <Search size={18} className="text-slate-400 flex-shrink-0" />
          <input
            type="text"
            placeholder="Buscar..."
            value={consultaBusqueda}
            onChange={(e) => establecerConsultaBusqueda(e.target.value)}
            className="bg-transparent border-none focus:outline-none text-sm text-slate-700 dark:text-slate-200 w-full placeholder-slate-400"
          />
        </div>

        {/* Búsqueda mobile - solo ícono */}
        <button className="md:hidden p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
          <Search size={18} />
        </button>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3">
        {/* Selector de Idioma */}
        <LanguageSelector variant="minimal" />

        {/* Alternador de Tema */}
        <button
          onClick={alternarTema}
          className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg sm:rounded-full transition-colors active:scale-95"
          aria-label={modoOscuro ? 'Activar modo claro' : 'Activar modo oscuro'}
        >
          {modoOscuro ? <Sun size={18} className="sm:w-5 sm:h-5" /> : <Moon size={18} className="sm:w-5 sm:h-5" />}
        </button>

        {/* Notifications */}
        <button
          className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg sm:rounded-full transition-colors relative active:scale-95"
          aria-label="Ver notificaciones"
        >
          <Bell size={18} className="sm:w-5 sm:h-5" />
          <span className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 w-2 h-2 sm:w-2.5 sm:h-2.5 bg-brand-600 rounded-full border-2 border-white dark:border-slate-900"></span>
        </button>

        {/* Perfil de Usuario */}
        <button
          onClick={alClicPerfil}
          className="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-4 border-l border-slate-200 dark:border-slate-700 hover:opacity-80 transition-opacity active:scale-95"
        >
          <div className="hidden lg:block text-right">
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate max-w-[150px]">
              {usuario.full_name || usuario.username || usuario.email}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {usuario.roles?.[0]?.nombre || 'Usuario'}
            </p>
          </div>
          {usuario.avatar ? (
            <img
              src={usuario.avatar.startsWith('http') ? usuario.avatar : `http://127.0.0.1:8000${usuario.avatar}`}
              alt={usuario.username || usuario.email}
              className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full object-cover ring-2 ring-white dark:ring-slate-800 shadow-sm"
            />
          ) : (
            <div className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-brand-600 flex items-center justify-center ring-2 ring-white dark:ring-slate-800 shadow-sm">
              <span className="text-white font-semibold text-xs sm:text-sm">
                {(usuario.username || usuario.email).charAt(0).toUpperCase()}
              </span>
            </div>
          )}
        </button>
      </div>
    </header>
  );
};

export default Header;
