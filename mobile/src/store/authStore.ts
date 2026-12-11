import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

import type { AuthRespuesta, Usuario } from '../types/dtos';

const CLAVE_SESION = 'gogroup.sesion';

type EstadoSesion = 'cargando' | 'autenticado' | 'anonimo';

interface SesionGuardada {
  token: string;
  expiraEn: string;
  usuario: Usuario;
  soloLectura?: boolean;
}

interface AuthState {
  estado: EstadoSesion;
  token: string | null;
  usuario: Usuario | null;
  /** Demo de invitado: solo consulta. */
  soloLectura: boolean;
  /** Lee la sesión guardada en expo-secure-store al abrir la app. */
  hidratar: () => Promise<void>;
  iniciarSesion: (auth: AuthRespuesta) => Promise<void>;
  actualizarUsuario: (usuario: Usuario) => Promise<void>;
  cerrarSesion: () => Promise<void>;
}

/** Funciones que se ejecutan ANTES de cerrar sesión, con el token todavía válido (p. ej. dar de baja el push). */
const antesDeCerrarSesion = new Set<() => Promise<unknown>>();
export function registrarAntesDeCerrarSesion(fn: () => Promise<unknown>) {
  antesDeCerrarSesion.add(fn);
  return () => antesDeCerrarSesion.delete(fn);
}

/** Funciones que se ejecutan al cerrar sesión (p. ej. limpiar la caché de React Query). */
const alCerrarSesion = new Set<() => void>();
export function registrarAlCerrarSesion(fn: () => void) {
  alCerrarSesion.add(fn);
}

export const useAuthStore = create<AuthState>((set, get) => ({
  estado: 'cargando',
  token: null,
  usuario: null,
  soloLectura: false,

  hidratar: async () => {
    try {
      const crudo = await SecureStore.getItemAsync(CLAVE_SESION);
      if (!crudo) return set({ estado: 'anonimo' });
      const sesion = JSON.parse(crudo) as SesionGuardada;
      // El JWT dura 24 h: si ya venció, se pide iniciar sesión de nuevo.
      if (new Date(sesion.expiraEn).getTime() <= Date.now()) {
        await SecureStore.deleteItemAsync(CLAVE_SESION);
        return set({ estado: 'anonimo' });
      }
      set({ estado: 'autenticado', token: sesion.token, usuario: sesion.usuario, soloLectura: sesion.soloLectura ?? false });
    } catch {
      set({ estado: 'anonimo', token: null, usuario: null, soloLectura: false });
    }
  },

  iniciarSesion: async ({ token, expiraEn, usuario, soloLectura = false }) => {
    const sesion: SesionGuardada = { token, expiraEn, usuario, soloLectura };
    await SecureStore.setItemAsync(CLAVE_SESION, JSON.stringify(sesion));
    set({ estado: 'autenticado', token, usuario, soloLectura });
  },

  actualizarUsuario: async (usuario) => {
    const crudo = await SecureStore.getItemAsync(CLAVE_SESION);
    if (get().token && crudo) {
      const sesion = JSON.parse(crudo) as SesionGuardada;
      await SecureStore.setItemAsync(CLAVE_SESION, JSON.stringify({ ...sesion, usuario }));
    }
    set({ usuario });
  },

  cerrarSesion: async () => {
    // Como máximo 3 s: sin internet, cerrar sesión no debe quedarse esperando.
    await Promise.race([Promise.allSettled([...antesDeCerrarSesion].map((fn) => fn())), new Promise((r) => setTimeout(r, 3000))]);
    await SecureStore.deleteItemAsync(CLAVE_SESION);
    set({ estado: 'anonimo', token: null, usuario: null, soloLectura: false });
    alCerrarSesion.forEach((fn) => fn());
  },
}));
