import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

const CLAVE = 'gogroup.servidor';

/** URL con la que se compiló la app (EXPO_PUBLIC_API_URL): la IP de la laptop en la red local. */
export const URL_DE_FABRICA = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

/**
 * Deja la URL en la forma "http://192.168.1.10:5080": sin espacios ni diagonal final, y con http://
 * si se escribió solo la IP. Regresa null si no parece una dirección válida.
 */
export function normalizarUrl(texto: string): string | null {
  let t = texto.trim().replace(/\/+$/, '').replace(/\/api$/i, '');
  if (!t) return null;
  if (!/^https?:\/\//i.test(t)) t = `http://${t}`;
  // Sin new URL(): en React Native su implementación es incompleta.
  const m = /^(https?):\/\/([a-z0-9.-]+)(:(\d{1,5}))?$/i.exec(t);
  if (!m || (m[4] && Number(m[4]) > 65535)) return null;
  return `${m[1].toLowerCase()}://${m[2].toLowerCase()}${m[3] ?? ''}`;
}

interface ServidorState {
  /** URL base de la API, sin /api. */
  url: string;
  hidratar: () => Promise<void>;
  cambiar: (url: string) => Promise<void>;
  restablecer: () => Promise<void>;
}

/**
 * Servidor de la API, guardado en el celular. Permite que el APK apunte a la laptop aunque cambie su IP
 * (otra red Wi-Fi en la feria) sin volver a compilar.
 */
export const useServidorStore = create<ServidorState>((set) => ({
  url: URL_DE_FABRICA,
  hidratar: async () => {
    try {
      const guardada = await SecureStore.getItemAsync(CLAVE);
      if (guardada) set({ url: guardada });
    } catch {
      // Sin almacenamiento seguro (raro): se queda la de fábrica.
    }
  },
  cambiar: async (url) => {
    set({ url });
    await SecureStore.setItemAsync(CLAVE, url);
  },
  restablecer: async () => {
    set({ url: URL_DE_FABRICA });
    await SecureStore.deleteItemAsync(CLAVE);
  },
}));

/** URL base actual (para usar fuera de componentes). */
export const urlServidor = () => useServidorStore.getState().url;
