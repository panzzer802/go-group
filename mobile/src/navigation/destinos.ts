import { createNavigationContainerRef } from '@react-navigation/native';
import * as Linking from 'expo-linking';
import { useEffect } from 'react';

import { codigoSchema } from '../schemas/viajeSchemas';
import { useAppStore } from '../store/appStore';
import type { RootStackParamList } from './tipos';

export const navegacion = createNavigationContainerRef<RootStackParamList>();

/** Código de un enlace de invitación (QR): gogroup://unirse?codigo=ABC234 o exp://…/--/unirse?codigo=ABC234 */
export function codigoDeEnlace(url: string | null): string | null {
  if (!url) return null;
  const { hostname, path, queryParams } = Linking.parse(url);
  if (hostname !== 'unirse' && path !== 'unirse') return null;
  const r = codigoSchema.safeParse(queryParams?.codigo);
  return r.success ? r.data : null;
}

/** Guarda el destino de los enlaces que abren la app (al arrancar o ya abierta). */
export function useEnlaces() {
  const irA = useAppStore((s) => s.irA);
  useEffect(() => {
    const atender = (url: string | null) => {
      const codigo = codigoDeEnlace(url);
      if (codigo) irA({ tipo: 'unirse', codigo });
    };
    Linking.getInitialURL().then(atender);
    const sub = Linking.addEventListener('url', (e) => atender(e.url));
    return () => sub.remove();
  }, [irA]);
}

/**
 * Abre el destino pendiente cuando sus pantallas ya existen: "unirse" y "viaje" necesitan sesión (si
 * escaneas el QR sin haber entrado, se abre después de iniciar sesión); "registro" necesita no tenerla.
 */
export function useDestinoPendiente(autenticado: boolean, splashTerminada: boolean) {
  const destino = useAppStore((s) => s.destino);
  const irA = useAppStore((s) => s.irA);
  useEffect(() => {
    if (!destino || !splashTerminada || (destino.tipo === 'registro') === autenticado) return;
    // Un cuadro después, React Navigation ya cambió entre las pantallas con y sin sesión.
    const t = setTimeout(() => {
      if (!navegacion.isReady()) return;
      if (destino.tipo === 'registro') navegacion.navigate('Registro');
      else if (destino.tipo === 'unirse') navegacion.navigate('Unirse', { codigo: destino.codigo });
      else {
        navegacion.navigate('Viaje', { screen: 'DetalleViaje', params: { id: destino.id } });
        // Desde una notificación (RF-19): encima del detalle, para que "atrás" regrese al viaje.
        if (destino.pantalla) navegacion.navigate('Viaje', { screen: destino.pantalla, params: { viajeId: destino.id } });
      }
      irA(null);
    }, 100);
    return () => clearTimeout(t);
  }, [destino, autenticado, splashTerminada, irA]);
}
