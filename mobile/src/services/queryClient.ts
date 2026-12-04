import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';

import { registrarAlCerrarSesion } from '../store/authStore';
import { ApiError } from './api';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // No se reintentan errores del cliente (4xx): solo fallas de red o del servidor.
      retry: (intentos, error) => {
        if (error instanceof ApiError && error.status && error.status < 500) return false;
        return intentos < 2;
      },
    },
  },
});

// Al volver a abrir la app se actualiza lo que está a la vista; en segundo plano no se consulta nada.
AppState.addEventListener('change', (estado) => focusManager.setFocused(estado === 'active'));

// Al cerrar sesión se borra la caché para no mostrar datos de otra cuenta.
registrarAlCerrarSesion(() => queryClient.clear());
