import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { Texto } from './Texto';

const COLORES = ['#fb923c', '#f43f5e', '#6366f1', '#34d399', '#fcd34d', '#38bdf8'];
const PIEZAS = 18;

interface Pieza {
  angulo: number;
  distancia: number;
  color: string;
  giro: number;
  ancho: number;
}

function PiezaConfeti({ pieza, progreso }: { pieza: Pieza; progreso: SharedValue<number> }) {
  const estilo = useAnimatedStyle(() => {
    const p = progreso.value;
    return {
      opacity: p < 0.75 ? 1 : 1 - (p - 0.75) * 4,
      transform: [
        { translateX: Math.cos(pieza.angulo) * pieza.distancia * p },
        // Sale hacia afuera y luego "cae" un poco (gravedad).
        { translateY: Math.sin(pieza.angulo) * pieza.distancia * p + 60 * p * p },
        { rotate: `${pieza.giro * p}deg` },
      ],
    };
  });
  return (
    <Animated.View
      style={[{ position: 'absolute', width: pieza.ancho, height: pieza.ancho * 0.45, borderRadius: 2, backgroundColor: pieza.color }, estilo]}
    />
  );
}

/**
 * Celebración al unirse a un viaje: emoji 🎉 que entra con resorte y se balancea
 * (rotate [0, -15, 15, 0] del prototipo) + ráfaga de confeti hecha con vistas animadas.
 * Con "Reducir movimiento" solo aparece el emoji.
 */
export function Celebracion({ titulo, subtitulo, claro = true }: { titulo: string; subtitulo?: string; claro?: boolean }) {
  const reducir = useReducedMotion();
  const escala = useSharedValue(0.6);
  const giro = useSharedValue(0);
  const progreso = useSharedValue(0);

  const piezas = useMemo<Pieza[]>(
    () =>
      Array.from({ length: PIEZAS }, (_, i) => ({
        angulo: (i / PIEZAS) * Math.PI * 2 + Math.random() * 0.4,
        distancia: 90 + Math.random() * 70,
        color: COLORES[i % COLORES.length],
        giro: (Math.random() - 0.5) * 720,
        ancho: 8 + Math.random() * 6,
      })),
    [],
  );

  useEffect(() => {
    escala.value = withSpring(1, { damping: 12, stiffness: 260 });
    if (reducir) return;
    giro.value = withDelay(150, withSequence(withTiming(-15, { duration: 150 }), withTiming(15, { duration: 200 }), withTiming(0, { duration: 150 })));
    progreso.value = withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) });
  }, [reducir, escala, giro, progreso]);

  const estiloEmoji = useAnimatedStyle(() => ({
    transform: [{ scale: escala.value }, { rotate: `${giro.value}deg` }],
  }));

  return (
    <View className="items-center py-4">
      <View style={styles.centro} pointerEvents="none">
        {!reducir && piezas.map((p, i) => <PiezaConfeti key={i} pieza={p} progreso={progreso} />)}
      </View>
      <Animated.View style={estiloEmoji}>
        <Texto style={{ fontSize: 56, lineHeight: 70 }}>🎉</Texto>
      </Animated.View>
      <Texto peso="bold" className={`mt-3 text-center text-lg ${claro ? 'text-slate-800' : 'text-white'}`}>
        {titulo}
      </Texto>
      {subtitulo ? (
        <Texto className={`text-center text-sm ${claro ? 'text-slate-500' : 'text-white/60'}`}>{subtitulo}</Texto>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  centro: { position: 'absolute', top: 50, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
});
