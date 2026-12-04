import { focusManager, onlineManager, QueryCache, QueryClient } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { AppState } from 'react-native';

import { registrarAlCerrarSesion } from '../store/authStore';
import type { ViajeResumen } from '../types/dtos';
import { ApiError } from './api';

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    // Si el servidor dice que un viaje ya no existe o que ya no eres integrante, sale de "Mis viajes" al momento.
    onError: (error, consulta) => {
      const [tipo, id] = consulta.queryKey;
      if (tipo !== 'viajes' || typeof id !== 'number' || !(error instanceof ApiError)) return;
      if (error.code === 'VIAJE_NO_ENCONTRADO' || error.code === 'NO_ES_MIEMBRO') {
        queryClient.setQueryData<ViajeResumen[]>(['viajes'], (lista) => lista?.filter((v) => v.id !== id));
      }
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Siempre se intenta (hay redes que reportan mal su estado); al recuperar la red se actualiza lo visible.
      networkMode: 'always',
      refetchOnReconnect: true,
      // No se reintentan errores del cliente (4xx): solo fallas de red o del servidor.
      retry: (intentos, error) => {
        if (error instanceof ApiError && error.status && error.status < 500) return false;
        return intentos < 2;
      },
    },
    // Sin red, guardar falla de inmediato con un mensaje: no se queda en espera ni se envía después por sorpresa.
    mutations: { networkMode: 'always' },
  },
});

// Avisa a React Query cuando se pierde o se recupera la red (Wi-Fi o datos).
onlineManager.setEventListener((marcar) => {
  const sub = Network.addNetworkStateListener((e) => marcar(e.isConnected !== false));
  return () => sub.remove();
});

// Al volver a abrir la app se actualiza lo que está a la vista; en segundo plano no se consulta nada.
AppState.addEventListener('change', (estado) => focusManager.setFocused(estado === 'active'));

// Al cerrar sesión se borra la caché para no mostrar datos de otra cuenta.
registrarAlCerrarSesion(() => queryClient.clear());
