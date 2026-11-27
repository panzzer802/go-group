import { useCallback } from 'react';
import { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

/**
 * Animación de "temblor" (equivale a x: [0, -10, 10, -8, 8, 0] del prototipo):
 * una secuencia de pequeños desplazamientos en X con withSequence.
 * El temblor es feedback (no decoración), por eso se conserva con "Reducir movimiento".
 */
export function useTemblor(amplitud = 10) {
  const x = useSharedValue(0);

  const temblar = useCallback(() => {
    const t = { duration: 50 };
    x.value = withSequence(
      withTiming(-amplitud, t),
      withTiming(amplitud, t),
      withTiming(-amplitud * 0.8, t),
      withTiming(amplitud * 0.8, t),
      withTiming(-amplitud * 0.4, t),
      withTiming(0, t),
    );
  }, [x, amplitud]);

  const estiloTemblor = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return { temblar, estiloTemblor };
}
