import { ChevronRight, User, Users } from '../ui/iconos';
import { memo } from 'react';
import { View } from 'react-native';

import { colores, TRAZO_ICONO } from '../../theme';
import type { Vaca, ViajeResumen } from '../../types/dtos';
import { rangoFechas, textoVaca } from '../../utils/formato';
import { Presionable } from '../ui/Presionable';
import { Texto } from '../ui/Texto';

/** Progreso de la vaca: texto "4 de 6 ya aportaron" y una barra fina estática (no anima el layout). */
export function ProgresoVaca({ vaca }: { vaca: Vaca }) {
  const fraccion = vaca.total > 0 ? Math.min(vaca.aportaron / vaca.total, 1) : 0;
  const texto = textoVaca(vaca.aportaron, vaca.total);
  return (
    <View className="gap-1.5" accessible accessibilityLabel={`Vaca: ${texto}`}>
      <Texto variante="secundario">{texto}</Texto>
      <View className="h-1 overflow-hidden rounded-full bg-borde">
        <View className="h-full rounded-full bg-acento" style={{ width: `${fraccion * 100}%` }} />
      </View>
    </View>
  );
}

interface Props {
  viaje: ViajeResumen;
  /** Recibe el id para que la pantalla pueda pasar una sola función estable (useCallback). */
  onAbrir: (id: number) => void;
}

/**
 * Tarjeta de "Mis viajes". Está memorizada (memo): si la lista se vuelve a renderizar,
 * solo se redibujan las tarjetas cuyos datos cambiaron.
 */
export const TarjetaViaje = memo(function TarjetaViaje({ viaje, onAbrir }: Props) {
  const grupal = viaje.tipo === 'Grupal';
  const Icono = grupal ? Users : User;
  const personas = viaje.totalMiembros;
  const organizador = grupal && viaje.miRol === 'Organizador';

  return (
    <Presionable
      onPress={() => onAbrir(viaje.id)}
      accessibilityRole="button"
      accessibilityLabel={`Viaje ${viaje.nombre} a ${viaje.destino}`}
      className="gap-3 rounded-xl border border-borde bg-superficie p-4"
    >
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-[10px] border border-borde">
          <Icono size={20} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
        </View>
        <View className="min-w-0 flex-1">
          <Texto variante="subtitulo" numberOfLines={1}>
            {viaje.nombre}
          </Texto>
          <Texto variante="secundario" numberOfLines={1}>
            {rangoFechas(viaje.fechaInicio, viaje.fechaFin)} · {grupal ? `${personas} ${personas === 1 ? 'persona' : 'personas'}` : 'Individual'}
            {organizador ? ' · Organizas' : ''}
          </Texto>
        </View>
        <ChevronRight size={20} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
      </View>
      {viaje.vaca ? <ProgresoVaca vaca={viaje.vaca} /> : null}
    </Presionable>
  );
});
