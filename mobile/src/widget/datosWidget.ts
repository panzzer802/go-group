import { differenceInCalendarDays, format } from 'date-fns';
import { es } from 'date-fns/locale';

import type { Actividad, ViajeResumen } from '../types/dtos';
import { fechaDesdeApi, fechaParaApi } from '../utils/formato';

/** Lo que muestra el widget (RF-20). Se calcula en la app y se guarda en el celular. */
export interface DatosWidget {
  viaje: string;
  destino: string;
  /** "Empieza en 3 días", "Hoy empieza", "Día 2 de 4"… */
  cuando: string;
  /** "07:00 · Subir al faro", o null si no hay actividades próximas. */
  siguiente: string | null;
  /** "Mañana", "Hoy", "Sáb 13 dic"… (cuándo es la siguiente actividad). */
  siguienteDia: string | null;
}

/** El viaje en curso o, si no hay, el próximo en empezar. */
export function proximoViaje(viajes: ViajeResumen[], hoy = new Date()): ViajeResumen | null {
  const h = fechaParaApi(hoy);
  return [...viajes].filter((v) => v.fechaFin >= h).sort((a, b) => a.fechaInicio.localeCompare(b.fechaInicio))[0] ?? null;
}

const diaRelativo = (fecha: string, hoy: Date) => {
  const d = differenceInCalendarDays(fechaDesdeApi(fecha), hoy);
  if (d === 0) return 'Hoy';
  if (d === 1) return 'Mañana';
  const t = format(fechaDesdeApi(fecha), 'EEE d MMM', { locale: es }).replace('.', '');
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export function calcularDatosWidget(viaje: ViajeResumen, actividades: Actividad[], ahora = new Date()): DatosWidget {
  const inicio = fechaDesdeApi(viaje.fechaInicio);
  const dias = differenceInCalendarDays(fechaDesdeApi(viaje.fechaFin), inicio) + 1;
  const faltan = differenceInCalendarDays(inicio, ahora);
  const cuando =
    faltan > 1 ? `Empieza en ${faltan} días` : faltan === 1 ? 'Empieza mañana' : faltan === 0 ? 'Empieza hoy' : `Día ${1 - faltan} de ${dias}`;

  // Siguiente actividad: la primera que todavía no empieza (las de hoy sin hora cuentan como pendientes).
  const hoy = fechaParaApi(ahora);
  const hora = format(ahora, 'HH:mm:ss');
  const siguiente = [...actividades]
    .filter((a) => a.fecha > hoy || (a.fecha === hoy && (a.horaInicio === null || a.horaInicio >= hora)))
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.horaInicio ?? '99').localeCompare(b.horaInicio ?? '99'))[0];

  return {
    viaje: viaje.nombre,
    destino: viaje.destino,
    cuando,
    siguiente: siguiente ? `${siguiente.horaInicio ? `${siguiente.horaInicio.slice(0, 5)} · ` : ''}${siguiente.titulo}` : null,
    siguienteDia: siguiente ? diaRelativo(siguiente.fecha, ahora) : null,
  };
}
