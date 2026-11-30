import { useEffect } from 'react';
import { View, type DimensionValue } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

interface Props {
  ancho?: DimensionValue;
  alto?: DimensionValue;
  redondeo?: number;
  className?: string;
}

/**
 * Bloque de carga: pulso suave de opacidad (solo opacidad, sin degradados ni medir el ancho).
 * Se detiene al desmontarse y queda estático con "Reducir movimiento".
 */
export function Skeleton({ ancho = '100%', alto = 16, redondeo = 8, className = '' }: Props) {
  const reducir = useReducedMotion();
  const opacidad = useSharedValue(1);

  useEffect(() => {
    if (reducir) return;
    opacidad.value = withRepeat(withTiming(0.45, { duration: 800, easing: Easing.inOut(Easing.quad) }), -1, true);
    return () => cancelAnimation(opacidad);
  }, [reducir, opacidad]);

  const estilo = useAnimatedStyle(() => ({ opacity: opacidad.value }));

  return (
    <Animated.View
      className={`bg-borde ${className}`}
      style={[{ width: ancho, height: alto, borderRadius: redondeo }, estilo]}
    />
  );
}

/** Skeleton con la forma de una tarjeta de "Mis viajes". */
export function SkeletonTarjetaViaje() {
  return (
    <View className="flex-row items-center gap-3 rounded-xl border border-borde bg-superficie p-4">
      <Skeleton ancho={40} alto={40} redondeo={10} />
      <View className="flex-1 gap-2">
        <Skeleton ancho="65%" alto={14} />
        <Skeleton ancho="40%" alto={10} />
      </View>
    </View>
  );
}
