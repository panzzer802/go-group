import { useCallback, useEffect, type ReactNode } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { resortes } from '../../theme';

interface Props {
  /** Se llama DESPUÉS de la animación de salida (p. ej. navigation.goBack). */
  onCerrada: () => void;
  /** Contenido; si es función, recibe `cerrar` para cerrar la hoja con animación. */
  children: ReactNode | ((cerrar: () => void) => ReactNode);
  /** Hoja blanca (como el prototipo) o de vidrio oscuro. */
  variante?: 'clara' | 'oscura';
}

/** Distancia (pt) o velocidad (pt/s) a partir de la cual soltar la hoja la cierra. */
const UMBRAL_DISTANCIA = 120;
const UMBRAL_VELOCIDAD = 900;

/**
 * Hoja inferior reutilizable:
 * - Sube con resorte al montarse (translateY: alto de pantalla → 0).
 * - Se arrastra hacia abajo con usePanGesture (Gesture Handler v3); hacia arriba ofrece resistencia.
 * - Al soltar: si pasó el umbral, se va hacia abajo y avisa con onCerrada; si no, regresa con resorte.
 * - El fondo oscuro se desvanece según la posición de la hoja (interpolate).
 * Se usa dentro de una pantalla con presentation: 'transparentModal'.
 */
export function HojaInferior({ onCerrada, children, variante = 'clara' }: Props) {
  const { height: alto } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const y = useSharedValue(alto);

  useEffect(() => {
    y.value = withSpring(0, resortes.hoja);
  }, [y]);

  const cerrar = useCallback(() => {
    y.value = withTiming(alto, { duration: 250 }, (terminada) => {
      if (terminada) scheduleOnRN(onCerrada);
    });
  }, [y, alto, onCerrada]);

  // Botón "atrás" de Android: cierra con animación en lugar de desaparecer de golpe.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      cerrar();
      return true;
    });
    return () => sub.remove();
  }, [cerrar]);

  const arrastre = usePanGesture({
    activeOffsetY: [-8, 8],
    onUpdate: (e) => {
      'worklet';
      // Hacia abajo sigue al dedo; hacia arriba solo se mueve un 15 % (resistencia).
      y.value = e.translationY > 0 ? e.translationY : e.translationY * 0.15;
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationY > UMBRAL_DISTANCIA || e.velocityY > UMBRAL_VELOCIDAD) {
        y.value = withTiming(alto, { duration: 220 }, (terminada) => {
          if (terminada) scheduleOnRN(onCerrada);
        });
      } else {
        y.value = withSpring(0, resortes.hoja);
      }
    },
  });

  const estiloHoja = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const estiloFondo = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [0, alto * 0.6], [1, 0], Extrapolation.CLAMP),
  }));

  const clara = variante === 'clara';

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.55)' }, estiloFondo]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={cerrar} accessibilityLabel="Cerrar" />
      </Animated.View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.contenedor} pointerEvents="box-none">
        <GestureDetector gesture={arrastre}>
          <Animated.View
            style={[estiloHoja, { paddingBottom: Math.max(bottom, 16) + 16 }]}
            className={`rounded-t-4xl px-6 pt-3 ${clara ? 'bg-white' : 'border-t border-white/15 bg-fondo-arriba'}`}
          >
            <View className={`mx-auto mb-5 h-1.5 w-12 rounded-full ${clara ? 'bg-slate-300' : 'bg-white/30'}`} />
            {typeof children === 'function' ? children(cerrar) : children}
          </Animated.View>
        </GestureDetector>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, justifyContent: 'flex-end' },
});
