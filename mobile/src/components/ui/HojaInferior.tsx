import { useCallback, useEffect, type ReactNode } from 'react';
import { BackHandler, KeyboardAvoidingView, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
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

import { colores, resortes } from '../../theme';

interface Props {
  /** Se llama DESPUÉS de la animación de salida (p. ej. navigation.goBack). */
  onCerrada: () => void;
  /** Se llama cuando la hoja terminó de subir (p. ej. para enfocar un campo y abrir el teclado). */
  onAbierta?: () => void;
  /** Contenido; si es función, recibe `cerrar` para cerrar la hoja con animación. */
  children: ReactNode | ((cerrar: () => void) => ReactNode);
  /**
   * 'hoja' (por defecto) sale desde abajo y se arrastra para cerrarla. 'centrada' es una ventana
   * en medio de la pantalla para formularios cortos (p. ej. "Unirme con código"): con el teclado
   * abierto se centra en el espacio que queda arriba de él.
   */
  variante?: 'hoja' | 'centrada';
}

/** Recorrido de la ventana centrada al entrar y salir (además del desvanecimiento). */
const RECORRIDO_CENTRADA = 48;

/** Distancia (dp) o velocidad (dp/s) a partir de la cual soltar la hoja la cierra. */
const UMBRAL_DISTANCIA = 120;
const UMBRAL_VELOCIDAD = 900;

/**
 * Hoja inferior reutilizable:
 * - Sube con resorte al montarse (translateY: alto de pantalla → 0) y avisa con onAbierta al terminar.
 *   Así el teclado se abre DESPUÉS de la animación, no a la mitad (antes la hoja daba un salto).
 * - Se arrastra hacia abajo con usePanGesture (Gesture Handler v3); hacia arriba ofrece resistencia.
 * - Al soltar: si pasó el umbral, se va hacia abajo y avisa con onCerrada; si no, regresa.
 * - KeyboardAvoidingView de React Native con "padding": la hoja sube con el teclado y, si no cabe,
 *   se encoge sin salirse por arriba (el de keyboard-controller la dejaba sin tamaño en iPhone).
 * - variante 'centrada': ventana en medio de la pantalla para formularios cortos.
 * Se usa dentro de una pantalla con presentation: 'transparentModal'.
 */
export function HojaInferior({ onCerrada, onAbierta, children, variante = 'hoja' }: Props) {
  const { height } = useWindowDimensions();
  const { bottom, top } = useSafeAreaInsets();
  const centrada = variante === 'centrada';
  // Distancia de entrada y salida: toda la pantalla para la hoja; un tramo corto para la ventana.
  const alto = centrada ? RECORRIDO_CENTRADA : height;
  const y = useSharedValue(alto);

  useEffect(() => {
    y.value = withSpring(0, resortes.hoja, (terminada) => {
      if (terminada && onAbierta) scheduleOnRN(onAbierta);
    });
    // Solo al montar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cerrar = useCallback(() => {
    y.value = withTiming(alto, { duration: 220 }, (terminada) => {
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
      y.value = e.translationY > 0 ? e.translationY : e.translationY * 0.15;
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationY > UMBRAL_DISTANCIA || e.velocityY > UMBRAL_VELOCIDAD) {
        y.value = withTiming(alto, { duration: 200 }, (terminada) => {
          if (terminada) scheduleOnRN(onCerrada);
        });
      } else {
        y.value = withSpring(0, resortes.hoja);
      }
    },
  });

  const estiloHoja = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }],
    opacity: centrada ? interpolate(y.value, [0, alto], [1, 0], Extrapolation.CLAMP) : 1,
  }));
  const estiloFondo = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [0, alto * (centrada ? 1 : 0.6)], [1, 0], Extrapolation.CLAMP),
  }));
  // Nunca más alta que la pantalla (debajo de la barra de estado): si el contenido no cabe, las listas
  // internas (ScrollView/FlatList con flexShrink) hacen scroll.
  const altoMaximo = height - top - 12;
  const contenido = typeof children === 'function' ? children(cerrar) : children;

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.6)' }, estiloFondo]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={cerrar} accessibilityLabel="Cerrar" />
      </Animated.View>

      {/* Con el teclado abierto, el espacio de arriba se encoge: la hoja (o la ventana) sube con él y,
          si no cabe, se encoge sin salirse por arriba (las listas internas usan flexShrink). */}
      <KeyboardAvoidingView behavior="padding" style={[styles.contenedor, { paddingTop: top + 12 }, centrada && styles.centrada]} pointerEvents="box-none">
        {centrada ? (
          <Animated.View style={[styles.ventana, { maxHeight: altoMaximo }, estiloHoja]}>
            {contenido}
          </Animated.View>
        ) : (
          <Animated.View style={[styles.hoja, { maxHeight: altoMaximo, paddingBottom: Math.max(bottom, 16) + 8 }, estiloHoja]}>
            {/* Solo esta franja arrastra la hoja: antes lo hacía todo el contenido y le ganaba el scroll a las listas. */}
            <GestureDetector gesture={arrastre}>
              <View collapsable={false} style={styles.agarradera}>
                <View style={styles.barrita} />
              </View>
            </GestureDetector>
            {contenido}
          </Animated.View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, justifyContent: 'flex-end' },
  centrada: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  // Estilos explícitos (no className) para que la hoja siempre sea opaca, anclada y con padding.
  hoja: {
    width: '100%',
    flexShrink: 1,
    backgroundColor: colores.superficie,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colores.borde,
    paddingHorizontal: 20,
  },
  ventana: {
    width: '100%',
    maxWidth: 448,
    flexShrink: 1,
    backgroundColor: colores.superficie,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colores.borde,
    padding: 20,
  },
  agarradera: { height: 44, marginHorizontal: -20, alignItems: 'center', justifyContent: 'center' },
  barrita: { width: 40, height: 4, borderRadius: 2, backgroundColor: colores.texto3 },
});
