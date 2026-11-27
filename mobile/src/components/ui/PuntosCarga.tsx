import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

function Punto({ progreso, color }: { progreso: SharedValue<number>; color: string }) {
  const estilo = useAnimatedStyle(() => ({
    opacity: 0.35 + progreso.value * 0.65,
    transform: [{ translateY: -4 * progreso.value }, { scale: 0.85 + progreso.value * 0.25 }],
  }));
  return <Animated.View style={[{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }, estilo]} />;
}

/** Indicador de carga: tres puntos que rebotan en cascada (corre en el hilo de UI). */
export function PuntosCarga({ color = '#fff' }: { color?: string }) {
  const a = useSharedValue(0);
  const b = useSharedValue(0);
  const c = useSharedValue(0);

  useEffect(() => {
    const ciclo = () => withRepeat(withSequence(withTiming(1, { duration: 280 }), withTiming(0, { duration: 280 })), -1);
    a.value = ciclo();
    b.value = withDelay(120, ciclo());
    c.value = withDelay(240, ciclo());
  }, [a, b, c]);

  return (
    <View className="h-5 flex-row items-center gap-1.5" accessibilityLabel="Cargando">
      <Punto progreso={a} color={color} />
      <Punto progreso={b} color={color} />
      <Punto progreso={c} color={color} />
    </View>
  );
}
