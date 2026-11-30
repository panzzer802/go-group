import type { LucideIcon } from './iconos';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { colores, TRAZO_ICONO } from '../../theme';
import { BotonAnimado } from './BotonAnimado';
import { Texto } from './Texto';

interface Props {
  icono: LucideIcon;
  titulo: string;
  descripcion?: string;
  accion?: { titulo: string; onPress: () => void };
}

/** Estado vacío o de error: ícono de línea en un círculo con borde, título, descripción y acción opcional. */
export function EstadoVacio({ icono: Icono, titulo, descripcion, accion }: Props) {
  return (
    <Animated.View entering={FadeIn.duration(250)} className="items-center rounded-xl border border-borde px-6 py-8">
      <View className="mb-4 h-14 w-14 items-center justify-center rounded-full border border-borde">
        <Icono size={24} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
      </View>
      <Texto variante="subtitulo" peso="semibold" className="text-center">
        {titulo}
      </Texto>
      {descripcion ? (
        <Texto variante="secundario" className="mt-1 text-center">
          {descripcion}
        </Texto>
      ) : null}
      {accion ? <BotonAnimado titulo={accion.titulo} onPress={accion.onPress} variante="secundario" compacto className="mt-5" /> : null}
    </Animated.View>
  );
}
