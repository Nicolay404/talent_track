import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import { useAuth } from '../../hooks/useAuth';
import { mapBackendRole } from '../../constants/roles';
import { UserRole } from '../../types';
import apiClient from '../../services/apiClient';

interface PropiedadesDashboardShell {
  children: React.ReactNode;
  pestanaActiva?: string;
  alCambiarPestana?: (pestana: string) => void;
}

export const DashboardShell: React.FC<PropiedadesDashboardShell> = ({
  children,
  pestanaActiva = 'dashboard',
  alCambiarPestana,
}) => {
  const { usuario, cerrarSesion } = useAuth();
  const [modoOscuro, establecerModoOscuro] = useState(false);
  const [menuMovilAbierto, establecerMenuMovilAbierto] = useState(false);
  const [bannersActivos, setBannersActivos] = useState<any[]>([]);

  // Obtener el rol del usuario
  const rolUsuario = usuario?.roles?.[0]?.nombre
    ? mapBackendRole(usuario.roles[0].nombre)
    : UserRole.EMPLOYEE;

  useEffect(() => {    const temaGuardado = localStorage.getItem('tt_theme');
    if (temaGuardado === 'dark' || (!temaGuardado && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      establecerModoOscuro(true);
    }
  }, []);

  useEffect(() => {
    if (modoOscuro) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('tt_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('tt_theme', 'light');
    }
  }, [modoOscuro]);

  const manejarCambioPestana = (pestana: string) => {
    if (alCambiarPestana) {
      alCambiarPestana(pestana);
    }
  };

  const manejarClicPerfil = () => {
    if (alCambiarPestana) {
      alCambiarPestana('profile');
    }
  };

  if (!usuario) {
    return null;
  }

  // Cargar banners activos para el usuario actual (segmentados por empresa)
  useEffect(() => {
    const cargarBanners = async () => {
      try {
        const respuesta = await apiClient.get('/api/core/active-banners/');
        setBannersActivos(respuesta.data || []);
      } catch (error) {
        console.error('Error cargando banners activos:', error);
      }
    };

    cargarBanners();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex font-sans text-slate-900 dark:text-slate-100">
      {/* Overlay del Sidebar Móvil */}
      {menuMovilAbierto && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => establecerMenuMovilAbierto(false)}
        />
      )}

      {/* Sidebar - Móvil y Escritorio */}
      <div
        className={`fixed inset-y-0 left-0 z-50 transform transition-transform md:relative md:translate-x-0 ${
          menuMovilAbierto ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Sidebar
          rol={rolUsuario || UserRole.EMPLOYEE}
          pestanaActiva={pestanaActiva}
          alCambiarPestana={manejarCambioPestana}
          alCerrarSesion={cerrarSesion}
          alCerrarMovil={() => establecerMenuMovilAbierto(false)}
        />
      </div>

      {/* Contenido Principal */}
      <main className="flex-1 min-w-0 overflow-hidden flex flex-col h-screen">
        {bannersActivos.length > 0 && (
          <div className="px-3 sm:px-4 md:px-6 lg:px-8 pt-3 space-y-2">
            {bannersActivos.map((banner) => {
              const baseClasses =
                banner.tipo === 'info'
                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                  : banner.tipo === 'warning'
                  ? 'bg-yellow-50 text-yellow-800 border-yellow-200'
                  : banner.tipo === 'error'
                  ? 'bg-red-50 text-red-800 border-red-200'
                  : 'bg-red-50 text-red-900 border-red-300';

              return (
                <div
                  key={banner.id}
                  className={`border rounded-md px-3 py-2 text-sm flex items-start gap-2 ${baseClasses}`}
                >
                  <span className="font-semibold">{banner.titulo}</span>
                  <span className="flex-1">{banner.mensaje}</span>
                </div>
              );
            })}
          </div>
        )}

        <Header
          usuario={usuario}
          modoOscuro={modoOscuro}
          alternarTema={() => establecerModoOscuro(!modoOscuro)}
          alClicMenuMovil={() => establecerMenuMovilAbierto(true)}
          alClicPerfil={manejarClicPerfil}
        />

        <div className="flex-1 overflow-auto p-3 sm:p-4 md:p-6 lg:p-8 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700 scrollbar-track-transparent">
          <div className="max-w-7xl mx-auto w-full">{children}</div>
        </div>
      </main>
    </div>
  );
};
