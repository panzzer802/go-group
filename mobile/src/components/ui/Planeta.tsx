import { memo, useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  type DerivedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';

import { colores } from '../../theme';

/** Mapa equirectangular de la Tierra (NASA Earth Observatory, dominio público). 1024 × 512, WebP. */
const TEXTURA = require('../../../assets/planeta/tierra.webp');

/** Duración de una vuelta completa de la Tierra y de una vuelta del avión (ms). */
const GIRO = 30000;
const ORBITA = 10000; // GIRO es múltiplo de ORBITA: el reloj puede reiniciarse en GIRO sin saltos.
/** Inclinación de la órbita (radianes; negativo = sube hacia la derecha). */
const INCLINACION = (-12 * Math.PI) / 180;
/** Posición inicial del mapa: América al centro (fracción de una vuelta). */
const INICIO = 0.972;
const ATMOSFERA = '#60A5FA';

interface Props {
  /** Diámetro de la esfera en dp. El componente mide 1.56 × tamano de ancho para que quepa la órbita. */
  tamano?: number;
  conAvion?: boolean;
  /** false = pausado (p. ej. la pantalla no tiene el foco). */
  activo?: boolean;
  /** true = pausado; lo calcula el scroll en el hilo de UI cuando el planeta sale de la vista. */
  fueraDeVista?: DerivedValue<boolean>;
}

/** Silueta de avión que apunta a la derecha (0°), para girarlo exactamente según la tangente. */
const AVION = 'M22 12c0-.8-.7-1.3-1.5-1.3H15L10 3H8l2.5 7.7H5.5L3.6 8H2l1.2 4L2 16h1.6l1.9-2.7h5L8 21h2l5-7.7h5.5c.8 0 1.5-.5 1.5-1.3z';

const Avion = memo(function Avion({ tamano }: { tamano: number }) {
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 24 24">
      <Path d={AVION} fill={colores.texto} />
    </Svg>
  );
});

/**
 * Sombreado estático encima del mapa: lado de noche con terminador suave, oscurecimiento del
 * borde, brillo especular y borde azul de atmósfera. Como no se anima, Android lo guarda como
 * textura (renderToHardwareTextureAndroid) y no lo vuelve a dibujar en cada cuadro.
 */
const Sombreado = memo(function Sombreado({ d }: { d: number }) {
  return (
    <View style={StyleSheet.absoluteFill} renderToHardwareTextureAndroid pointerEvents="none">
      <Svg width={d} height={d}>
        <Defs>
          <RadialGradient id="noche" cx="32%" cy="30%" r="85%">
            <Stop offset="0.42" stopColor="#000" stopOpacity={0} />
            <Stop offset="0.72" stopColor="#000" stopOpacity={0.5} />
            <Stop offset="1" stopColor="#000" stopOpacity={0.88} />
          </RadialGradient>
          <RadialGradient id="borde" cx="50%" cy="50%" r="50%">
            <Stop offset="0.78" stopColor={ATMOSFERA} stopOpacity={0} />
            <Stop offset="0.97" stopColor={ATMOSFERA} stopOpacity={0.28} />
            <Stop offset="1" stopColor={ATMOSFERA} stopOpacity={0.4} />
          </RadialGradient>
          <RadialGradient id="brillo" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#fff" stopOpacity={0.28} />
            <Stop offset="1" stopColor="#fff" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={d / 2} cy={d / 2} r={d / 2} fill="url(#borde)" />
        <Circle cx={d / 2} cy={d / 2} r={d / 2} fill="url(#noche)" />
        <Ellipse cx={d * 0.33} cy={d * 0.28} rx={d * 0.2} ry={d * 0.14} fill="url(#brillo)" />
      </Svg>
    </View>
  );
});

/**
 * Planeta "¿A dónde vamos?":
 * 1. Mapa real de la Tierra (dos copias seguidas) que se desplaza dentro de un círculo recortado:
 *    así parece que la esfera gira de oeste a este.
 * 2. Sombreado estático que le da volumen (noche, terminador, brillo y atmósfera).
 * 3. Avión vectorial en una órbita elíptica inclinada: gira según la tangente de la trayectoria;
 *    por delante se ve encima y un poco más grande; por detrás, más pequeño, tenue y tapado por la esfera.
 *
 * Rendimiento: un solo reloj (useFrameCallback) en el hilo de UI mueve el mapa y el avión.
 * Se detiene si la pantalla no tiene el foco (`activo`), si el planeta salió de la vista
 * (`fueraDeVista`) o con "Reducir movimiento". No hay setState por cuadro.
 */
export function Planeta({ tamano = 176, conAvion = true, activo = true, fueraDeVista }: Props) {
  const reducir = useReducedMotion();
  const d = tamano;
  const ancho = Math.round(d * 1.56);
  const alto = Math.round(d * 1.12);
  const cx = ancho / 2;
  const cy = alto / 2;
  const rx = d * 0.72;
  const ry = d * 0.22;
  const tamAvion = Math.round(d * 0.13);
  const halo = d / 2 + Math.max(6, d * 0.05);

  const tiempo = useSharedValue(INICIO * GIRO);

  const reloj = useFrameCallback((cuadro) => {
    'worklet';
    if (fueraDeVista?.value) return;
    const dt = Math.min(cuadro.timeSincePreviousFrame ?? 16, 64); // evita saltos al volver de una pausa
    tiempo.value = (tiempo.value + dt) % GIRO;
  }, false);

  useEffect(() => {
    reloj.setActive(activo && !reducir);
  }, [activo, reducir, reloj]);

  // Mapa: de -2d a 0 en una vuelta (cada copia mide 2d de ancho = 360°; la esfera muestra 180°).
  const estiloMapa = useAnimatedStyle(() => ({
    transform: [{ translateX: -2 * d + (tiempo.value / GIRO) * 2 * d }],
  }));

  // Posición del avión en la elipse, ya inclinada, más su ángulo y profundidad.
  const avion = useDerivedValue(() => {
    const th = ((tiempo.value % ORBITA) / ORBITA) * Math.PI * 2;
    const s = Math.sin(th);
    const c = Math.cos(th);
    const x0 = rx * c;
    const y0 = ry * s;
    const ci = Math.cos(INCLINACION);
    const si = Math.sin(INCLINACION);
    return {
      x: cx + x0 * ci - y0 * si,
      y: cy + x0 * si + y0 * ci,
      // Tangente: derivada de (rx·cosθ, ry·sinθ) = (-rx·sinθ, ry·cosθ), más la inclinación.
      angulo: Math.atan2(ry * c, -rx * s) + INCLINACION,
      // sinθ > 0 = mitad de abajo = más cerca de quien mira.
      profundidad: s,
    };
  });

  const estiloAvion = (alFrente: boolean) => {
    'worklet';
    const a = avion.value;
    const frente = Math.min(Math.max((a.profundidad + 0.2) / 0.4, 0), 1);
    const escala = 0.78 + 0.32 * ((a.profundidad + 1) / 2);
    return {
      opacity: alFrente ? frente : (1 - frente) * 0.5,
      transform: [
        { translateX: a.x - tamAvion / 2 },
        { translateY: a.y - tamAvion / 2 },
        { rotate: `${a.angulo}rad` },
        { scale: escala },
      ],
    };
  };
  const estiloAvionFrente = useAnimatedStyle(() => estiloAvion(true));
  const estiloAvionAtras = useAnimatedStyle(() => estiloAvion(false));

  // Mitades de la órbita: la de atrás (arriba) va debajo de la esfera; la de adelante, encima.
  const giroSvg = `rotate(${(INCLINACION * 180) / Math.PI} ${cx} ${cy})`;
  const mitadAtras = `M ${cx + rx} ${cy} A ${rx} ${ry} 0 0 0 ${cx - rx} ${cy}`;
  const mitadFrente = `M ${cx + rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx - rx} ${cy}`;
  const capaAvion = { position: 'absolute' as const, left: 0, top: 0, width: tamAvion, height: tamAvion };

  return (
    <View style={{ width: ancho, height: alto }} accessibilityRole="image" accessibilityLabel="La Tierra girando con un avión en órbita">
      {/* Halo de atmósfera, fino y estático */}
      <Svg width={ancho} height={alto} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
            <Stop offset={(d / 2 / halo).toFixed(3)} stopColor={ATMOSFERA} stopOpacity={0.22} />
            <Stop offset="1" stopColor={ATMOSFERA} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={cx} cy={cy} r={halo} fill="url(#halo)" />
        {conAvion && <Path d={mitadAtras} transform={giroSvg} stroke={colores.texto} strokeOpacity={0.12} strokeWidth={1} strokeDasharray="3 5" fill="none" />}
      </Svg>

      {conAvion && (
        <Animated.View pointerEvents="none" style={[capaAvion, estiloAvionAtras]}>
          <Avion tamano={tamAvion} />
        </Animated.View>
      )}

      {/* Esfera: mapa en movimiento recortado en círculo + sombreado estático */}
      <View
        style={{
          position: 'absolute',
          left: cx - d / 2,
          top: cy - d / 2,
          width: d,
          height: d,
          borderRadius: d / 2,
          overflow: 'hidden',
          backgroundColor: '#0A1A3A',
        }}
      >
        <Animated.View style={[{ flexDirection: 'row', width: d * 4, height: d }, estiloMapa]}>
          <Image source={TEXTURA} style={{ width: d * 2, height: d }} fadeDuration={0} />
          <Image source={TEXTURA} style={{ width: d * 2, height: d }} fadeDuration={0} />
        </Animated.View>
        <Sombreado d={d} />
      </View>

      {conAvion && (
        <>
          <Svg width={ancho} height={alto} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Path d={mitadFrente} transform={giroSvg} stroke={colores.texto} strokeOpacity={0.22} strokeWidth={1} strokeDasharray="3 5" fill="none" />
          </Svg>
          <Animated.View pointerEvents="none" style={[capaAvion, estiloAvionFrente]}>
            <Avion tamano={tamAvion} />
          </Animated.View>
        </>
      )}
    </View>
  );
}
