import { memo, useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

/** Generador pseudoaleatorio con semilla: las estrellas quedan siempre en el mismo lugar. */
function aleatorio(semilla: number) {
  let s = semilla;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

interface Estrella {
  x: number;
  y: number;
  r: number;
  opacidad: number;
}

const FIJAS = 90;
const PARPADEAN = 10;

/** Una estrella que sube y baja su brillo despacio (hilo de UI, sin pasar por JS). */
function EstrellaParpadeante({ e, retraso, duracion, activo }: { e: Estrella; retraso: number; duracion: number; activo: boolean }) {
  const brillo = useSharedValue(0.25);
  useEffect(() => {
    if (!activo) {
      cancelAnimation(brillo);
      return;
    }
    brillo.value = withDelay(retraso, withRepeat(withTiming(1, { duration: duracion, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(brillo);
  }, [activo, brillo, duracion, retraso]);
  const estilo = useAnimatedStyle(() => ({ opacity: brillo.value }));
  const d = e.r * 2;
  return (
    <Animated.View
      style={[{ position: 'absolute', left: e.x - e.r, top: e.y - e.r, width: d, height: d, borderRadius: e.r, backgroundColor: '#FFFFFF' }, estilo]}
    />
  );
}

/**
 * Fondo de espacio: estrellas pequeñas fijas (un solo SVG, una sola vista nativa) y unas pocas que
 * parpadean suave con Reanimated. Ligero: 10 animaciones de opacidad y nada se redibuja en JS.
 * `activo` = false pausa el parpadeo (p. ej. cuando la pantalla no tiene el foco).
 */
export const Estrellas = memo(function Estrellas({ activo = true, semilla = 7 }: { activo?: boolean; semilla?: number }) {
  const { width, height } = useWindowDimensions();
  const { fijas, parpadean } = useMemo(() => {
    const azar = aleatorio(semilla);
    const crear = (grande: boolean): Estrella => ({
      x: azar() * width,
      y: azar() * height,
      r: grande ? 1 + azar() * 0.8 : 0.4 + azar() * 0.8,
      opacidad: 0.25 + azar() * 0.55,
    });
    return {
      fijas: Array.from({ length: FIJAS }, () => crear(false)),
      parpadean: Array.from({ length: PARPADEAN }, () => crear(true)),
    };
  }, [width, height, semilla]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={height}>
        {fijas.map((e, i) => (
          <Circle key={i} cx={e.x} cy={e.y} r={e.r} fill="#FFFFFF" opacity={e.opacidad} />
        ))}
      </Svg>
      {parpadean.map((e, i) => (
        <EstrellaParpadeante key={i} e={e} retraso={i * 370} duracion={1600 + (i % 4) * 500} activo={activo} />
      ))}
    </View>
  );
});
