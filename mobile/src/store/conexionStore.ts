import { create } from 'zustand';

interface ConexionState {
  /** true cuando la última petición no obtuvo ninguna respuesta del servidor. */
  sinConexion: boolean;
  marcar: (sinConexion: boolean) => void;
}

/** Estado de la conexión con la API. Lo actualizan los interceptores de services/api.ts. */
export const useConexionStore = create<ConexionState>((set, get) => ({
  sinConexion: false,
  marcar: (sinConexion) => {
    if (get().sinConexion !== sinConexion) set({ sinConexion });
  },
}));
