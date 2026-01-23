import React, { createContext, useCallback, useEffect, useState } from 'react';
import apiClient, { API_URL } from '../services/apiClient';
import { User } from '../types';

export type UsuarioAutenticado = User;

export type ValorContextoAuth = {
  usuario: UsuarioAutenticado | null;
  tokenAcceso: string | null;
  rolActivo: string | null;
  iniciarSesion: (email: string, password: string) => Promise<void>;
  cerrarSesion: () => void;
  establecerRolActivo: (rol: string) => void;
  actualizarUsuario: (nuevoUsuario?: UsuarioAutenticado) => Promise<void>;
  cargando: boolean;
};

export const AuthContext = createContext<ValorContextoAuth | undefined>(undefined);

export const useAuth = () => {
    const context = React.useContext(AuthContext);
    if (context === undefined) {
      throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [usuario, establecerUsuario] = useState<UsuarioAutenticado | null>(null);
  const [tokenAcceso, establecerTokenAcceso] = useState<string | null>(null);
  const [rolActivo, establecerRolActivoEstado] = useState<string | null>(null);
  const [cargando, establecerCargando] = useState(() => {
    // Si hay un token en localStorage, empezamos en estado cargando
    return typeof window !== 'undefined' && !!localStorage.getItem('tt_access');
  });

  // Cargar datos de localStorage al iniciar
  useEffect(() => {
    const token = localStorage.getItem('tt_access');
    const rolGuardado = localStorage.getItem('tt_active_role');
    
    if (token) {
      establecerTokenAcceso(token);
      // Inmediatamente cargar datos del usuario
      establecerCargando(true);
      apiClient.get<UsuarioAutenticado>(`${API_URL}/api/users/users/me/`)
        .then(respuesta => {
          establecerUsuario(respuesta.data);
        })
        .catch(error => {
          console.error('Token inválido o expirado:', error);
          // Si el token es inválido, limpiar todo
          localStorage.removeItem('tt_access');
          localStorage.removeItem('tt_refresh');
          localStorage.removeItem('tt_active_role');
          establecerTokenAcceso(null);
          establecerRolActivoEstado(null);
        })
        .finally(() => {
          establecerCargando(false);
        });
    }
    if (rolGuardado) {
      establecerRolActivoEstado(rolGuardado);
    }
  }, []);

  const actualizarUsuario = useCallback(async (nuevoUsuario?: UsuarioAutenticado) => {
    if (nuevoUsuario) {
      // Si se proporciona un usuario, actualizar directamente
      establecerUsuario(nuevoUsuario);
      return;
    }

    // Si no se proporciona, hacer fetch
    if (!tokenAcceso) return;

    try {
      establecerCargando(true);
      const respuesta = await apiClient.get<UsuarioAutenticado>(`${API_URL}/api/users/users/me/`);
      establecerUsuario(respuesta.data);
    } catch (error) {
      console.error('Error al actualizar usuario:', error);
    } finally {
      establecerCargando(false);
    }
  }, [tokenAcceso]);

  const iniciarSesion = useCallback(async (email: string, password: string) => {
    try {
      establecerCargando(true);
      
      // Autenticar con el backend
      const { data } = await apiClient.post(`${API_URL}/api/auth/login/`, {
        email,
        password,
      });

      // Guardar tokens
      localStorage.setItem('tt_access', data.access);
      localStorage.setItem('tt_refresh', data.refresh);
      establecerTokenAcceso(data.access);

      // Obtener datos del usuario
      const respuestaUsuario = await apiClient.get<UsuarioAutenticado>(`${API_URL}/api/users/users/me/`);
      establecerUsuario(respuestaUsuario.data);

      // Establecer rol por defecto
      const primerRol = respuestaUsuario.data.roles[0]?.nombre ?? null;
      if (primerRol) {
        localStorage.setItem('tt_active_role', primerRol);
        establecerRolActivoEstado(primerRol);
      }
    } catch (error) {
      console.error('Error al iniciar sesión:', error);
      throw error;
    } finally {
      establecerCargando(false);
    }
  }, []);

  const cerrarSesion = useCallback(() => {
    localStorage.removeItem('tt_access');
    localStorage.removeItem('tt_refresh');
    localStorage.removeItem('tt_active_role');
    establecerUsuario(null);
    establecerTokenAcceso(null);
    establecerRolActivoEstado(null);
  }, []);

  const establecerRolActivo = useCallback((rol: string) => {
    localStorage.setItem('tt_active_role', rol);
    establecerRolActivoEstado(rol);
  }, []);

  // Auto-cargar datos del usuario cuando hay token pero no usuario
  useEffect(() => {
    if (tokenAcceso && !usuario && !cargando) {
      actualizarUsuario();
    }
  }, [tokenAcceso, usuario, cargando, actualizarUsuario]);

  const valor: ValorContextoAuth = {
    usuario,
    tokenAcceso,
    rolActivo,
    iniciarSesion,
    cerrarSesion,
    establecerRolActivo,
    actualizarUsuario,
    cargando,
  };

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
};
