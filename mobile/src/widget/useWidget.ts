import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { clavesItinerario } from '../hooks/useItinerario';
import { clavesViajes } from '../hooks/useViajes';
import { itinerarioService } from '../services/itinerarioService';
import { viajesService } from '../services/viajesService';
import { calcularDatosWidget, proximoViaje } from './datosWidget';
import { actualizarWidget, HAY_WIDGET } from './widget';

/**
 * RF-20: al abrir la app (o volver a ella) recalcula el próximo viaje y su siguiente actividad y
 * actualiza el widget. Sin sesión, el widget invita a iniciarla. Si no hay red, se queda lo último.
 */
export function useWidget(conSesion: boolean) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!HAY_WIDGET) return;
    const refrescar = async () => {
      if (!conSesion) return actualizarWidget(false, null);
      try {
        const viajes = await qc.fetchQuery({ queryKey: clavesViajes.todos, queryFn: viajesService.listar, staleTime: 60_000 });
        const viaje = proximoViaje(viajes);
        if (!viaje) return actualizarWidget(true, null);
        const actividades = await qc.fetchQuery({
          queryKey: clavesItinerario.actividades(viaje.id),
          queryFn: () => itinerarioService.actividades(viaje.id),
          staleTime: 60_000,
        });
        await actualizarWidget(true, calcularDatosWidget(viaje, actividades));
      } catch {
        // Sin conexión: el widget conserva lo último que se guardó.
      }
    };
    refrescar();
    const sub = AppState.addEventListener('change', (e) => {
      if (e === 'active') refrescar();
    });
    return () => sub.remove();
  }, [conSesion, qc]);
}
