import { create } from 'zustand';

/** Pantalla que se abrirá en cuanto exista (ver navigation/destinos.ts). */
export type Destino = { tipo: 'unirse'; codigo: string } | { tipo: 'viaje'; id: number } | { tipo: 'registro' };

interface AppState {
  /** La Splash animada ya terminó (solo se muestra una vez al abrir la app). */
  splashTerminada: boolean;
  terminarSplash: () => void;
  destino: Destino | null;
  irA: (destino: Destino | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  splashTerminada: false,
  terminarSplash: () => set({ splashTerminada: true }),
  destino: null,
  irA: (destino) => set({ destino }),
}));
