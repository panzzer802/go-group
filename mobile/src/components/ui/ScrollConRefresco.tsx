import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, ScrollView, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptica } from '../../hooks/haptica';
import { curvas } from '../../theme';
import { Texto } from './Texto';

const UMBRAL = 80; // cuánto hay que jalar para refrescar
const MAXIMO = 130; // tope del jalón
const ALTO_CARGANDO = 64; // altura que se queda abierta mientras se refresca

interface Props {
  children: ReactNode;
  /** Debe regresar una promesa (p. ej. refetch de React Query); al resolverse, el indicador se cierra. */
  onRefrescar: () => Promise<unknown>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

/**
 * ScrollView con pull-to-refresh propio (Android no tiene "rebote", así que no basta con onScroll):
 * - usePanGesture corre en paralelo (simultaneousWith) con el scroll nativo.
 * - Solo cuenta el jalón cuando el scroll está hasta arriba (scrollY ≤ 0).
 * - El contenido baja (translateY = jalón) y aparece un avión que gira alrededor del mundo.
 * - Al soltar después del umbral: háptico, el avión gira en bucle y se llama onRefrescar().
 */
export function ScrollConRefresco({ children, onRefrescar, contentContainerStyle }: Props) {
  const jalon = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const inicio = useSharedValue(-1); // translationY en el momento en que el scroll llegó arriba
  const refrescando = useSharedValue(false);
  const giro = useSharedValue(0);

  const disparar = async () => {
    haptica.media();
    giro.value = withRepeat(withTiming(giro.value + 360, curvas.lineal(900)), -1, false);
    try {
      await onRefrescar();
    } finally {
      cancelAnimation(giro);
      refrescando.value = false;
      jalon.value = withSpring(0, { damping: 18, stiffness: 180 });
    }
  };

  const pan = usePanGesture({
    activeOffsetY: 6,
    failOffsetX: [-24, 24],
    onBegin: () => {
      'worklet';
      inicio.value = -1;
    },
    onUpdate: (e) => {
      'worklet';
      if (refrescando.value) return;
      if (scrollY.value > 0) {
        inicio.value = -1;
        return;
      }
      if (inicio.value < 0) inicio.value = e.translationY;
      const distancia = Math.max(0, e.translationY - inicio.value);
      jalon.value = Math.min(distancia * 0.5, MAXIMO); // 0.5 = resistencia
    },
    onDeactivate: () => {
      'worklet';
      if (refrescando.value) return;
      if (jalon.value >= UMBRAL) {
        refrescando.value = true;
        jalon.value = withSpring(ALTO_CARGANDO, { damping: 18, stiffness: 220 });
        scheduleOnRN(disparar);
      } else {
        jalon.value = withSpring(0, { damping: 18, stiffness: 220 });
      }
    },
  });

  const estiloContenido = useAnimatedStyle(() => ({ transform: [{ translateY: jalon.value }] }));

  const estiloIndicador = useAnimatedStyle(() => ({
    height: jalon.value,
    opacity: interpolate(jalon.value, [0, UMBRAL * 0.6], [0, 1], Extrapolation.CLAMP),
  }));

  const estiloAvion = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${jalon.value * 3 + giro.value}deg` },
      { translateY: -18 },
      { rotate: '45deg' },
    ],
  }));

  const estiloMundo = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(jalon.value, [0, UMBRAL], [0.4, 1], Extrapolation.CLAMP) }],
  }));

  const estiloListo = useAnimatedStyle(() => ({ opacity: jalon.value >= UMBRAL || refrescando.value ? 1 : 0 }));
  const estiloJala = useAnimatedStyle(() => ({ opacity: jalon.value >= UMBRAL || refrescando.value ? 0 : 1 }));

  return (
    <View style={{ flex: 1 }}>
      <Animated.View pointerEvents="none" style={[styles.indicador, estiloIndicador]}>
        <Animated.View style={[styles.mundo, estiloMundo]}>
          <Texto style={{ fontSize: 26, lineHeight: 32 }}>🌎</Texto>
          <Animated.View style={[StyleSheet.absoluteFill, styles.centro, estiloAvion]}>
            <Texto style={{ fontSize: 14, lineHeight: 18 }}>✈️</Texto>
          </Animated.View>
        </Animated.View>
        <View>
          <Animated.View style={estiloJala}>
            <Texto peso="medium" className="text-xs text-white/60">
              Jala para actualizar
            </Texto>
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, estiloListo]}>
            <Texto peso="medium" className="text-xs text-amber-200">
              ¡Despegando!
            </Texto>
          </Animated.View>
        </View>
      </Animated.View>

      <GestureDetector gesture={pan}>
        <ScrollView
          simultaneousWith={pan}
          onScroll={(e) => {
            scrollY.value = e.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={16}
          overScrollMode="never"
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={contentContainerStyle}
        >
          <Animated.View style={estiloContenido}>{children}</Animated.View>
        </ScrollView>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  indicador: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    overflow: 'hidden',
  },
  mundo: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  centro: { alignItems: 'center', justifyContent: 'center' },
});
