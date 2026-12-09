import { create } from 'zustand';

/** Pantalla que se abrirá en cuanto exista (ver navigation/destinos.ts). */
/** Pantalla del viaje que abre una notificación (RF-19). */
export type PantallaAviso = 'PaseLista' | 'Votaciones' | 'Gastos' | 'Vaca';

export type Destino = { tipo: 'unirse'; codigo: string } | { tipo: 'viaje'; id: number; pantalla?: PantallaAviso } | { tipo: 'registro' };

/** Latitud y longitud null = quitar la ubicación. */
export type UbicacionElegida = { latitud: number | null; longitud: number | null; nombre: string | null };

interface AppState {
  /** La Splash animada ya terminó (solo se muestra una vez al abrir la app). */
  splashTerminada: boolean;
  terminarSplash: () => void;
  destino: Destino | null;
  irA: (destino: Destino | null) => void;
  /** Monto en pesos que el convertidor manda al formulario de gasto (RF-21). */
  montoConvertido: string | null;
  usarMonto: (monto: string | null) => void;
  /** Ubicación que el selector de mapa manda al formulario de actividad (RF-18). */
  ubicacionElegida: UbicacionElegida | null;
  elegirUbicacion: (u: UbicacionElegida | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  splashTerminada: false,
  terminarSplash: () => set({ splashTerminada: true }),
  destino: null,
  irA: (destino) => set({ destino }),
  montoConvertido: null,
  usarMonto: (montoConvertido) => set({ montoConvertido }),
  ubicacionElegida: null,
  elegirUbicacion: (ubicacionElegida) => set({ ubicacionElegida }),
}));
