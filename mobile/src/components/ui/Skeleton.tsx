import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { curvas, degradados } from '../../theme';

interface Props {
  ancho?: DimensionValue;
  alto?: DimensionValue;
  redondeo?: number;
  className?: string;
}

/**
 * Bloque de carga con brillo (shimmer): un degradado blanco translúcido cruza el bloque
 * de izquierda a derecha en bucle. Con "Reducir movimiento" queda estático.
 */
export function Skeleton({ ancho = '100%', alto = 16, redondeo = 12, className = '' }: Props) {
  const reducir = useReducedMotion();
  const [anchoReal, setAnchoReal] = useState(0);
  const progreso = useSharedValue(0);

  useEffect(() => {
    if (reducir || anchoReal === 0) return;
    progreso.value = withRepeat(withTiming(1, curvas.lineal(1200)), -1, false);
    return () => cancelAnimation(progreso);
  }, [reducir, anchoReal, progreso]);

  const estilo = useAnimatedStyle(() => ({
    transform: [{ translateX: -anchoReal + progreso.value * anchoReal * 2 }],
  }));

  return (
    <View
      onLayout={(e) => setAnchoReal(e.nativeEvent.layout.width)}
      className={`overflow-hidden bg-white/10 ${className}`}
      style={{ width: ancho, height: alto, borderRadius: redondeo }}
    >
      {anchoReal > 0 && (
        <Animated.View style={[StyleSheet.absoluteFill, { width: anchoReal }, estilo]}>
          <LinearGradient colors={degradados.brillo} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
      )}
    </View>
  );
}

/** Skeleton con la forma de una tarjeta de "Mis viajes". */
export function SkeletonTarjetaViaje() {
  return (
    <View className="flex-row items-center gap-3 rounded-3xl border border-white/10 bg-white/5 p-3">
      <Skeleton ancho={48} alto={48} redondeo={14} />
      <View className="flex-1 gap-2">
        <Skeleton ancho="70%" alto={14} />
        <Skeleton ancho="45%" alto={10} />
        <Skeleton ancho="100%" alto={6} redondeo={3} />
      </View>
    </View>
  );
}
