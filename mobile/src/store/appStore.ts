import { create } from 'zustand';

interface AppState {
  /** La Splash animada ya terminó (solo se muestra una vez al abrir la app). */
  splashTerminada: boolean;
  terminarSplash: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  splashTerminada: false,
  terminarSplash: () => set({ splashTerminada: true }),
}));
