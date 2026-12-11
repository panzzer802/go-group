import { View } from 'react-native';

import { colores, TRAZO_ICONO } from '../../theme';
import type { ViajeDetalle } from '../../types/dtos';
import { duracionDias, pesos, rangoFechas } from '../../utils/formato';
import { Plegable, Texto } from '../ui';
import { CalendarDays, Clock, Users, Wallet, type LucideIcon } from '../ui/iconos';

function Fila({ icono: Icono, etiqueta, valor, ultima = false }: { icono: LucideIcon; etiqueta: string; valor: string; ultima?: boolean }) {
  return (
    <View className={`flex-row items-center gap-3 py-3 ${ultima ? '' : 'border-b border-borde'}`}>
      <Icono size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
      <Texto variante="secundario" className="flex-1">
        {etiqueta}
      </Texto>
      <Texto className="max-w-[62%] text-right" numberOfLines={2}>
        {valor}
      </Texto>
    </View>
  );
}

/**
 * Resumen del viaje, plegado por defecto. Plegado muestra el total del presupuesto; desplegado, las
 * fechas, la duración, las personas y la cuenta "por persona × personas = total".
 */
export function ResumenViaje({ viaje }: { viaje: ViajeDetalle }) {
  const grupal = viaje.tipo === 'Grupal';
  const personas = grupal ? Math.max(1, viaje.numeroPersonas ?? 1) : 1;
  const porPersona = viaje.presupuestoPorPersona;
  const total = porPersona === null ? null : porPersona * personas;
  return (
    <Plegable titulo="Resumen del viaje" detalle={total === null ? undefined : pesos(total)}>
      <Fila icono={CalendarDays} etiqueta="Fechas" valor={rangoFechas(viaje.fechaInicio, viaje.fechaFin)} />
      <Fila icono={Clock} etiqueta="Duración" valor={`${duracionDias(viaje.fechaInicio, viaje.fechaFin)} días`} />
      {grupal ? <Fila icono={Users} etiqueta="Personas" valor={String(personas)} /> : null}
      <Fila
        icono={Wallet}
        etiqueta="Presupuesto"
        valor={
          porPersona === null
            ? 'Sin presupuesto'
            : grupal
              ? `${pesos(porPersona)} por persona × ${personas} = ${pesos(total ?? 0)}`
              : pesos(porPersona)
        }
        ultima
      />
    </Plegable>
  );
}
