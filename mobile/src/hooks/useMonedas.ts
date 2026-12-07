import { useQuery } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';

import { monedasService } from '../services/monedasService';
import type { TiposCambio } from '../types/dtos';

const CLAVE = 'gogroup.tipos-cambio';

/** Tipos de cambio y de dónde salieron: del servidor o de la copia del celular (sin conexión con la API). */
export type TiposCambioApp = TiposCambio & { delCelular?: boolean };

/**
 * Tipos de cambio (RF-21). Cada respuesta se guarda en el celular. Si la API no responde (p. ej. la
 * laptop sin red en la feria), se usa esa copia marcada como desactualizada. Solo si nunca se ha
 * descargado se muestra el error.
 */
export function useTiposCambio() {
  return useQuery({
    queryKey: ['monedas', 'tipos-cambio'],
    queryFn: async (): Promise<TiposCambioApp> => {
      try {
        const t = await monedasService.tiposCambio();
        SecureStore.setItemAsync(CLAVE, JSON.stringify(t)).catch(() => {});
        return t;
      } catch (e) {
        const guardado = await SecureStore.getItemAsync(CLAVE).catch(() => null);
        if (guardado) return { ...(JSON.parse(guardado) as TiposCambio), desactualizado: true, delCelular: true };
        throw e;
      }
    },
    staleTime: 60 * 60 * 1000,
    retry: 1,
  });
}
