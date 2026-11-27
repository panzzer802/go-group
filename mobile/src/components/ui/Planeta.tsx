import { LinearGradient } from 'expo-linear-gradient';
import { memo, useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { colores, curvas, degradados } from '../../theme';

interface Props {
  /** Diámetro total del componente (el prototipo usa 176 = h-44). */
  tamano?: number;
  /** Mostrar el avión en órbita. */
  conAvion?: boolean;
  /** Duración de una vuelta de los continentes (ms). */
  duracionGiro?: number;
}

/** Continentes en SVG. Se dibujan dos copias seguidas para que el bucle no tenga "salto". */
const Continentes = memo(function Continentes({ ancho, alto }: { ancho: number; alto: number }) {
  return (
    <Svg width={ancho} height={alto} viewBox="0 0 160 160" preserveAspectRatio="none">
      <G fill={colores.acento.esmeralda} opacity={0.9}>
        <Path d="M20 40 q15 -15 35 -5 q10 10 -2 22 q-10 8 -5 20 q-12 6 -22 -6 q-12 -14 -6 -31z" />
        <Path d="M80 25 q20 -8 38 4 q8 14 -6 20 q-16 4 -22 -4 q-14 -6 -10 -20z" />
        <Path d="M95 75 q22 -6 30 12 q6 22 -12 34 q-14 8 -20 -6 q-6 -14 -4 -24 q-2 -10 6 -16z" />
        <Path d="M30 100 q14 -4 20 8 q4 14 -8 20 q-12 2 -16 -10 q-2 -12 4 -18z" />
      </G>
    </Svg>
  );
});

/**
 * Planeta "¿A dónde vamos?":
 * 1. Halo que respira (escala + opacidad en bucle).
 * 2. Esfera con degradado y sombra interna (gradiente radial en SVG).
 * 3. Continentes que se desplazan en X dentro de un círculo recortado (overflow hidden):
 *    al moverse de 0 a -diámetro en bucle lineal, parece que el planeta gira.
 * 4. Avión ✈ que da vueltas en una órbita punteada (rotate 0 → 360°).
 * Todo corre en el hilo de UI con Reanimated. Con "Reducir movimiento" el planeta queda quieto.
 */
export function Planeta({ tamano = 176, conAvion = true, duracionGiro = 16000 }: Props) {
  const reducirMovimiento = useReducedMotion();

  const desplazamiento = useSharedValue(0); // 0 → 1 (una vuelta de continentes)
  const halo = useSharedValue(0); // 0 ↔ 1 (respiración)
  const orbita = useSharedValue(0); // 0 → 360 grados

  const margen = tamano * 0.09; // espacio entre el halo y la esfera (inset-4 del prototipo)
  const diametro = tamano - margen * 2;

  useEffect(() => {
    if (reducirMovimiento) return;
    desplazamiento.value = withRepeat(withTiming(1, curvas.lineal(duracionGiro)), -1, false);
    halo.value = withRepeat(withTiming(1, curvas.respirar(2000)), -1, true);
    orbita.value = withRepeat(withTiming(360, curvas.lineal(7000)), -1, false);
    return () => {
      cancelAnimation(desplazamiento);
      cancelAnimation(halo);
      cancelAnimation(orbita);
    };
  }, [reducirMovimiento, duracionGiro, desplazamiento, halo, orbita]);

  const estiloContinentes = useAnimatedStyle(() => ({
    transform: [{ translateX: -desplazamiento.value * diametro }],
  }));

  const estiloHalo = useAnimatedStyle(() => ({
    opacity: 0.5 + halo.value * 0.35,
    transform: [{ scale: 1 + halo.value * 0.15 }],
  }));

  const estiloOrbita = useAnimatedStyle(() => ({
    transform: [{ rotate: `${orbita.value}deg` }],
  }));

  const orbitaTamano = tamano + 16; // -inset-2
  const tamanoAvion = Math.round(tamano * 0.115);

  return (
    <View style={{ width: tamano, height: tamano }} accessibilityRole="image" accessibilityLabel="Planeta girando">
      {/* 1. Halo (gradiente radial = blur-2xl del prototipo) */}
      <Animated.View style={[StyleSheet.absoluteFill, estiloHalo]} pointerEvents="none">
        <Svg width={tamano} height={tamano}>
          <Defs>
            <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
              <Stop offset="0.55" stopColor={colores.acento.cielo} stopOpacity={0.55} />
              <Stop offset="1" stopColor={colores.acento.cielo} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={tamano / 2} cy={tamano / 2} r={tamano / 2} fill="url(#halo)" />
        </Svg>
      </Animated.View>

      {/* 2. Esfera recortada */}
      <View
        style={{
          position: 'absolute',
          left: margen,
          top: margen,
          width: diametro,
          height: diametro,
          borderRadius: diametro / 2,
          overflow: 'hidden',
        }}
      >
        <LinearGradient colors={degradados.planeta} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />

        {/* 3. Continentes en bucle: dos copias de ancho = diámetro */}
        <Animated.View style={[{ position: 'absolute', top: 0, left: 0, flexDirection: 'row' }, estiloContinentes]}>
          <Continentes ancho={diametro} alto={diametro} />
          <Continentes ancho={diametro} alto={diametro} />
        </Animated.View>

        {/* Sombra interna + brillo: dan volumen de esfera */}
        <Svg width={diametro} height={diametro} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id="sombra" cx="35%" cy="32%" r="78%">
              <Stop offset="0.5" stopColor="#000" stopOpacity={0} />
              <Stop offset="1" stopColor="#000" stopOpacity={0.5} />
            </RadialGradient>
            <RadialGradient id="brillo" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#fff" stopOpacity={0.45} />
              <Stop offset="1" stopColor="#fff" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={diametro / 2} cy={diametro / 2} r={diametro / 2} fill="url(#sombra)" />
          <Ellipse
            cx={diametro * 0.3}
            cy={diametro * 0.22}
            rx={diametro * 0.2}
            ry={diametro * 0.1}
            fill="url(#brillo)"
            transform={`rotate(-25 ${diametro * 0.3} ${diametro * 0.22})`}
          />
        </Svg>
      </View>

      {/* 4. Órbita punteada + avión */}
      {conAvion && (
        <>
          <Svg width={orbitaTamano} height={orbitaTamano} style={{ position: 'absolute', left: -8, top: -8 }} pointerEvents="none">
            <Circle
              cx={orbitaTamano / 2}
              cy={orbitaTamano / 2}
              r={orbitaTamano / 2 - 1}
              stroke="rgba(255,255,255,0.25)"
              strokeWidth={1}
              strokeDasharray="4 4"
              fill="none"
            />
          </Svg>
          <Animated.View
            pointerEvents="none"
            style={[{ position: 'absolute', left: -8, top: -8, width: orbitaTamano, height: orbitaTamano }, estiloOrbita]}
          >
            <Text
              style={{
                position: 'absolute',
                left: orbitaTamano / 2 - tamanoAvion * 0.65,
                top: -tamanoAvion * 0.65,
                fontSize: tamanoAvion,
                transform: [{ rotate: '45deg' }],
              }}
            >
              ✈️
            </Text>
          </Animated.View>
        </>
      )}
    </View>
  );
}
