import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { haptica } from '../../hooks/haptica';
import { colores, TRAZO_ICONO } from '../../theme';
import { ChevronDown } from './iconos';
import { Presionable } from './Presionable';
import { Texto } from './Texto';

interface Props {
  titulo: string;
  /** Texto a la derecha del título, visible también plegado (p. ej. el total). */
  detalle?: string;
  abiertoInicial?: boolean;
  children: ReactNode;
}

/** Tarjeta con título que se despliega y se pliega al tocarla. */
export function Plegable({ titulo, detalle, abiertoInicial = false, children }: Props) {
  const [abierto, setAbierto] = useState(abiertoInicial);
  const giro = useSharedValue(abiertoInicial ? 1 : 0);
  useEffect(() => {
    giro.value = withTiming(abierto ? 1 : 0, { duration: 200 });
  }, [abierto, giro]);
  const estiloFlecha = useAnimatedStyle(() => ({ transform: [{ rotate: `${giro.value * 180}deg` }] }));
  return (
    <View className="rounded-xl border border-borde bg-superficie px-4">
      <Presionable
        onPress={() => {
          haptica.seleccion();
          setAbierto((a) => !a);
        }}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierto }}
        accessibilityLabel={detalle ? `${titulo}, ${detalle}` : titulo}
        className="flex-row items-center gap-3 py-3.5"
      >
        <Texto variante="etiqueta" className="flex-1">
          {titulo}
        </Texto>
        {detalle ? (
          <Texto peso="semibold" numberOfLines={1}>
            {detalle}
          </Texto>
        ) : null}
        <Animated.View style={estiloFlecha}>
          <ChevronDown size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
        </Animated.View>
      </Presionable>
      {abierto ? (
        <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)} className="border-t border-borde pb-2 pt-1">
          {children}
        </Animated.View>
      ) : null}
    </View>
  );
}
