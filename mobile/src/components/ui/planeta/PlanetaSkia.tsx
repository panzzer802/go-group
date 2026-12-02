import { memo, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import {
  Canvas,
  Circle,
  DashPathEffect,
  FilterMode,
  Group,
  ImageShader,
  MipmapMode,
  Path,
  Shader,
  Skia,
  rect,
  useImage,
  vec,
} from '@shopify/react-native-skia';
import {
  cancelAnimation,
  Easing,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withDecay,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptica } from '../../../hooks/haptica';

import { colores } from '../../../theme';
import { PlanetaRespaldo } from './PlanetaRespaldo';
import { COLOR_OCEANO_OSCURO, medidasPlaneta, type PropsPlaneta } from './medidas';
import { SOMBREADOR_ESFERA } from './sombreador';

/** Mapa equirectangular de la Tierra (NASA Earth Observatory, dominio público). 1024 × 512, WebP. */
const TEXTURA = require('../../../../assets/planeta/tierra.webp');

// Si el shader no compila en este dispositivo, el error sale al importar este archivo y
// Planeta.tsx usa el respaldo estático.
const EFECTO = Skia.RuntimeEffect.Make(SOMBREADOR_ESFERA);
if (!EFECTO) throw new Error('No se pudo compilar el shader de la esfera');

const DOS_PI = Math.PI * 2;
const GRAD = Math.PI / 180;
/** Velocidades en radianes por milisegundo: la Tierra da una vuelta en 30 s; el avión, en 10 s. */
const VEL_GIRO = DOS_PI / 30000;
const VEL_AVION = DOS_PI / 10000;
/** América al centro al abrir la pantalla. */
const LON_INICIAL = -95 * GRAD;
/** Inclinación de reposo (se ve un poco más el hemisferio norte). */
const LAT_BASE = 12 * GRAD;
/** Límite de la inclinación con el dedo (±30°) para que el mundo no se voltee. */
const LAT_MAX = 30 * GRAD;
/** Pausa y duración del regreso al giro automático después de soltar. */
const ESPERA_REGRESO = 500;
const DURACION_REGRESO = 1500;
/** Inclinación de la órbita del avión (negativo = sube hacia la derecha). */
const INCLINACION_ORBITA = -12 * GRAD;
/** El avión empieza por delante del planeta (sin θ > 0). */
const AVION_INICIAL = Math.PI / 3;
/** Luz desde arriba a la izquierda y un poco al frente. */
const SOL = (() => {
  const v = [-0.55, 0.45, 0.7];
  const l = Math.hypot(v[0], v[1], v[2]);
  return v.map((c) => c / l);
})();

/** Ícono `plane` de lucide (24 × 24, de trazo). La nariz apunta arriba a la derecha (-45°). */
const AVION = Skia.Path.MakeFromSVGString(
  'M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z',
)!;

/**
 * Planeta "¿A dónde vamos?" dibujado con Skia en un solo Canvas, de atrás hacia adelante:
 * 1. Mitad trasera de la órbita y avión cuando va por detrás (la esfera lo tapa después).
 * 2. Círculo oscuro de carga (se desvanece cuando la textura está lista).
 * 3. Esfera: un shader proyecta la textura de la NASA sobre una esfera 3D con luz y atmósfera.
 * 4. Mitad delantera de la órbita y avión cuando va por delante.
 *
 * Rendimiento: un solo reloj (useFrameCallback) en el hilo de UI actualiza valores compartidos que
 * Skia lee directamente (uniforms y transformaciones): no hay setState por cuadro. El reloj se
 * detiene sin foco, fuera de la vista o con "Reducir movimiento".
 */
export const PlanetaSkia = memo(function PlanetaSkia({ tamano = 176, conAvion = true, activo = true, fueraDeVista, onArrastre }: PropsPlaneta) {
  const reducir = useReducedMotion();
  const m = medidasPlaneta(tamano);
  const { ancho, alto, cx, cy, radio, rx, ry, tamAvion } = m;

  // Si la textura no se puede decodificar, se usa el respaldo estático.
  const [errorTextura, setErrorTextura] = useState(false);
  const textura = useImage(TEXTURA, () => setErrorTextura(true));
  const aparicion = useSharedValue(0);
  useEffect(() => {
    if (textura) aparicion.value = withTiming(1, { duration: 450 });
  }, [textura, aparicion]);

  // Estado de la animación (todo en el hilo de UI).
  const giroAuto = useSharedValue(0);
  const latitud = useSharedValue(LAT_BASE);
  const orbita = useSharedValue(AVION_INICIAL);
  /** Giro que aporta el dedo (arrastre + inercia). Va aparte de giroAuto para que no se peleen. */
  const giroDedo = useSharedValue(0);
  /** 0 = giro automático detenido (mientras se arrastra), 1 = velocidad normal. */
  const factorAuto = useSharedValue(1);
  const inicioDedo = useSharedValue(0);
  const inicioLat = useSharedValue(LAT_BASE);

  const reloj = useFrameCallback((cuadro) => {
    'worklet';
    if (fueraDeVista?.value) return;
    const dt = Math.min(cuadro.timeSincePreviousFrame ?? 16, 64); // evita saltos al volver de una pausa
    giroAuto.value = (giroAuto.value - dt * VEL_GIRO * factorAuto.value) % DOS_PI; // hacia el este: la longitud del centro baja
    orbita.value = (orbita.value + dt * VEL_AVION) % DOS_PI;
  }, false);

  useEffect(() => {
    reloj.setActive(activo && !reducir);
  }, [activo, reducir, reloj]);

  /**
   * Girar el mundo con el dedo.
   * - activeOffsetX: el gesto se ACTIVA solo después de 10 px en horizontal.
   * - failOffsetY: si antes el dedo recorre 10 px en vertical, el gesto FALLA y gana el scroll.
   * Una vez activo, también se usa el movimiento vertical para inclinar (latitud).
   * Mover el dedo 1 radio de la esfera equivale a girar 1 radián (la superficie "sigue" al dedo).
   */
  const avisar = (arrastrando: boolean) => {
    if (arrastrando) haptica.ligera();
    onArrastre?.(arrastrando);
  };
  const arrastre = usePanGesture({
    activeOffsetX: [-10, 10],
    failOffsetY: [-10, 10],
    onActivate: () => {
      'worklet';
      cancelAnimation(giroDedo);
      cancelAnimation(latitud);
      cancelAnimation(factorAuto);
      giroDedo.value = giroDedo.value % DOS_PI; // mismo ángulo, número pequeño
      inicioDedo.value = giroDedo.value;
      inicioLat.value = latitud.value;
      factorAuto.value = withTiming(0, { duration: 150 });
      scheduleOnRN(avisar, true);
    },
    onUpdate: (e) => {
      'worklet';
      // Arrastrar a la derecha mueve la superficie a la derecha: la longitud del centro baja.
      giroDedo.value = inicioDedo.value - e.translationX / radio;
      // Arrastrar hacia abajo acerca el polo norte a quien mira.
      latitud.value = Math.min(Math.max(inicioLat.value + e.translationY / radio, -LAT_MAX), LAT_MAX);
    },
    onDeactivate: (e) => {
      'worklet';
      const regresar = () => {
        'worklet';
        factorAuto.value = withDelay(ESPERA_REGRESO, withTiming(1, { duration: DURACION_REGRESO }));
        latitud.value = withDelay(
          ESPERA_REGRESO,
          withTiming(LAT_BASE, { duration: DURACION_REGRESO, easing: Easing.inOut(Easing.quad) }),
        );
      };
      if (reducir) {
        // Sin inercia ni regreso animado: el mundo se queda donde lo dejó el dedo.
        return;
      }
      latitud.value = withDecay({ velocity: e.velocityY / radio, clamp: [-LAT_MAX, LAT_MAX] });
      giroDedo.value = withDecay({ velocity: -e.velocityX / radio }, (terminada) => {
        'worklet';
        if (terminada) regresar(); // si un nuevo arrastre la interrumpe, no regresa
      });
    },
    onFinalize: () => {
      'worklet';
      scheduleOnRN(avisar, false);
    },
  });

  const uniforms = useDerivedValue(() => ({
    centro: vec(cx, cy),
    radio,
    halo: m.halo / radio,
    tamTex: vec(textura?.width() ?? 1024, textura?.height() ?? 512),
    lon: LON_INICIAL + giroAuto.value + giroDedo.value,
    lat: latitud.value,
    sol: SOL,
    aparicion: aparicion.value,
  }));
  const opacidadCarga = useDerivedValue(() => 1 - aparicion.value);

  // Avión: posición en la elipse inclinada, ángulo de la tangente y profundidad.
  const avion = useDerivedValue(() => {
    const th = orbita.value;
    const s = Math.sin(th);
    const c = Math.cos(th);
    const x0 = rx * c;
    const y0 = ry * s;
    const ci = Math.cos(INCLINACION_ORBITA);
    const si = Math.sin(INCLINACION_ORBITA);
    // Tangente = derivada de (rx·cosθ, ry·sinθ) = (-rx·sinθ, ry·cosθ), más la inclinación de la órbita.
    const angulo = Math.atan2(ry * c, -rx * s) + INCLINACION_ORBITA;
    // Un poco más grande por delante (sinθ > 0 = mitad de abajo = más cerca) y más chico por detrás.
    const escala = (tamAvion / 24) * (0.8 + 0.3 * ((s + 1) / 2));
    return {
      transform: [
        { translateX: cx + x0 * ci - y0 * si },
        { translateY: cy + x0 * si + y0 * ci },
        { rotate: angulo + Math.PI / 4 }, // el ícono ya apunta a -45°
        { scale: escala },
        { translateX: -12 },
        { translateY: -12 },
      ],
      frente: s > 0,
    };
  });
  // Cambiar de capa ocurre en los extremos de la elipse (fuera del disco): el cambio no se nota.
  const transformAvion = useDerivedValue(() => avion.value.transform);
  const opacidadFrente = useDerivedValue(() => (avion.value.frente ? 1 : 0));
  const opacidadAtras = useDerivedValue(() => (avion.value.frente ? 0 : 1));

  const orbitas = useMemo(() => {
    const atras = Skia.Path.MakeFromSVGString(`M ${cx + rx} ${cy} A ${rx} ${ry} 0 0 0 ${cx - rx} ${cy}`)!;
    const frente = Skia.Path.MakeFromSVGString(`M ${cx + rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx - rx} ${cy}`)!;
    return { atras, frente };
  }, [cx, cy, rx, ry]);
  const giroOrbita = [{ rotate: INCLINACION_ORBITA }];
  const origen = vec(cx, cy);

  const dibujarAvion = (opacidad: typeof opacidadFrente) => (
    <Group transform={transformAvion} opacity={opacidad}>
      <Path path={AVION} color={colores.fondo} style="fill" />
      <Path path={AVION} color={colores.texto} style="stroke" strokeWidth={2} strokeJoin="round" strokeCap="round" />
    </Group>
  );

  if (!EFECTO || errorTextura) return <PlanetaRespaldo tamano={tamano} />;

  return (
    <GestureDetector gesture={arrastre}>
      <View
        style={{ width: ancho, height: alto }}
        accessibilityRole="image"
        accessibilityLabel="La Tierra con un avión en órbita. Desliza horizontalmente para girarla."
      >
        <Canvas style={{ width: ancho, height: alto }}>
          {conAvion && (
            <>
              <Group transform={giroOrbita} origin={origen}>
                <Path path={orbitas.atras} color={colores.texto} opacity={0.12} style="stroke" strokeWidth={1}>
                  <DashPathEffect intervals={[3, 5]} />
                </Path>
              </Group>
              {dibujarAvion(opacidadAtras)}
            </>
          )}

          <Circle cx={cx} cy={cy} r={radio} color={COLOR_OCEANO_OSCURO} opacity={opacidadCarga} />

          {textura && (
            <Circle cx={cx} cy={cy} r={radio + m.halo}>
              <Shader source={EFECTO} uniforms={uniforms}>
                <ImageShader
                  image={textura}
                  tx="repeat"
                  ty="clamp"
                  fit="none"
                  rect={rect(0, 0, textura.width(), textura.height())}
                  sampling={{ filter: FilterMode.Linear, mipmap: MipmapMode.None }}
                />
              </Shader>
            </Circle>
          )}

          {conAvion && (
            <>
              <Group transform={giroOrbita} origin={origen}>
                <Path path={orbitas.frente} color={colores.texto} opacity={0.22} style="stroke" strokeWidth={1}>
                  <DashPathEffect intervals={[3, 5]} />
                </Path>
              </Group>
              {dibujarAvion(opacidadFrente)}
            </>
          )}
        </Canvas>
      </View>
    </GestureDetector>
  );
});
