import { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptica } from '../../hooks/haptica';
import { colores, TRAZO_ICONO } from '../../theme';
import { Gogo, NOMBRE_MASCOTA } from '../ui/Gogo';
import { Coins, Dices, X, type LucideIcon } from '../ui/iconos';
import { Texto } from '../ui/Texto';

const BURBUJA = 64;
const RADIO = 104;
/** Alto de la barra de pestañas sin el área segura (TabBarAnimada). */
const ALTO_BARRA = 62;
/** Margen de la burbuja respecto a la orilla derecha y a la barra de pestañas. */
const MARGEN_DERECHA = 20;
const MARGEN_ABAJO = 16;
/**
 * Zona cuadrada (esquina inferior derecha) que contiene el abanico completo. En Android una vista
 * no recibe toques fuera de los límites de su padre, por eso las opciones no pueden salirse de aquí.
 */
const ZONA = BURBUJA + RADIO + 90;
/** Centro de la burbuja medido desde la esquina superior izquierda de la zona. */
const CENTRO_X = ZONA - MARGEN_DERECHA - BURBUJA / 2;
const CENTRO_Y = ZONA - MARGEN_ABAJO - BURBUJA / 2;

interface Opcion {
  clave: string;
  etiqueta: string;
  /** Ángulo en grados: 90 = arriba, 180 = a la izquierda. */
  angulo: number;
  tamano: number;
  icono?: LucideIcon;
  onPress: () => void;
}

/** Una opción del abanico: sale de la burbuja hacia su ángulo, con un pequeño retraso por orden. */
function OpcionAbanico({ o, i, p, onElegir }: { o: Opcion; i: number; p: SharedValue<number>; onElegir: (o: Opcion) => void }) {
  const rad = (o.angulo * Math.PI) / 180;
  const estilo = useAnimatedStyle(() => {
    const t = interpolate(p.value, [i * 0.12, 0.76 + i * 0.12], [0, 1], Extrapolation.CLAMP);
    return {
      opacity: t,
      transform: [{ translateX: Math.cos(rad) * RADIO * t }, { translateY: -Math.sin(rad) * RADIO * t }, { scale: 0.4 + 0.6 * t }],
    };
  });
  const Icono = o.icono;
  return (
    <Animated.View style={[styles.opcion, { left: CENTRO_X - (o.tamano + 40) / 2, top: CENTRO_Y - o.tamano / 2 }, estilo]}>
      <Pressable
        onPress={() => onElegir(o)}
        accessibilityRole="button"
        accessibilityLabel={o.etiqueta}
        hitSlop={6}
        style={{ alignItems: 'center', width: o.tamano + 40 }}
      >
        {Icono ? (
          <View style={[styles.circulo, { width: o.tamano, height: o.tamano, borderRadius: o.tamano / 2 }]}>
            <Icono size={22} color={colores.texto} strokeWidth={TRAZO_ICONO} />
          </View>
        ) : (
          <Gogo tamano={o.tamano} />
        )}
        <Texto variante="secundario" className="mt-1 text-texto" style={{ fontSize: 12 }} numberOfLines={1}>
          {o.etiqueta}
        </Texto>
      </Pressable>
    </Animated.View>
  );
}

interface Props {
  onAsistente: () => void;
  onConvertidor: () => void;
  onRuleta: () => void;
}

/**
 * Burbuja flotante de Inicio con Gogo. Al tocarla se abren en abanico el Asistente (el más grande),
 * el Convertidor y la Ruleta; se cierra al tocar fuera, al elegir una opción o con "atrás".
 */
export function BurbujaGogo({ onAsistente, onConvertidor, onRuleta }: Props) {
  const { bottom } = useSafeAreaInsets();
  const [abierta, setAbierta] = useState(false);
  const p = useSharedValue(0);

  useEffect(() => {
    p.value = abierta ? withSpring(1, { damping: 18, stiffness: 220 }) : withTiming(0, { duration: 180 });
  }, [abierta, p]);

  useEffect(() => {
    if (!abierta) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setAbierta(false);
      return true;
    });
    return () => sub.remove();
  }, [abierta]);

  const opciones: Opcion[] = [
    { clave: 'asistente', etiqueta: NOMBRE_MASCOTA, angulo: 95, tamano: 60, onPress: onAsistente },
    { clave: 'convertidor', etiqueta: 'Convertidor', angulo: 137, tamano: 48, icono: Coins, onPress: onConvertidor },
    { clave: 'ruleta', etiqueta: 'Ruleta', angulo: 178, tamano: 48, icono: Dices, onPress: onRuleta },
  ];

  const elegir = (o: Opcion) => {
    haptica.seleccion();
    setAbierta(false);
    o.onPress();
  };

  const estiloFondo = useAnimatedStyle(() => ({ opacity: p.value }));
  const estiloIcono = useAnimatedStyle(() => ({ transform: [{ rotate: `${p.value * 90}deg` }] }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Tocar fuera cierra el abanico. */}
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.55)' }, estiloFondo]} pointerEvents={abierta ? 'auto' : 'none'}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setAbierta(false)} accessibilityLabel="Cerrar el menú" />
      </Animated.View>

      <View style={[styles.zona, { bottom: ALTO_BARRA + Math.max(bottom, 8) }]} pointerEvents="box-none">
        <View style={StyleSheet.absoluteFill} pointerEvents={abierta ? 'box-none' : 'none'}>
          {opciones.map((o, i) => (
            <OpcionAbanico key={o.clave} o={o} i={i} p={p} onElegir={elegir} />
          ))}
        </View>
        <Pressable
          onPress={() => {
            haptica.seleccion();
            setAbierta((a) => !a);
          }}
          accessibilityRole="button"
          accessibilityLabel={abierta ? 'Cerrar el menú' : `Abrir a ${NOMBRE_MASCOTA}: asistente, convertidor y ruleta`}
          accessibilityState={{ expanded: abierta }}
          style={styles.burbuja}
        >
          {abierta ? (
            <Animated.View style={estiloIcono}>
              <X size={26} color={colores.texto} strokeWidth={TRAZO_ICONO} />
            </Animated.View>
          ) : (
            <Gogo tamano={BURBUJA - 6} borde={false} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  zona: { position: 'absolute', right: 0, width: ZONA, height: ZONA },
  burbuja: {
    position: 'absolute',
    right: MARGEN_DERECHA,
    bottom: MARGEN_ABAJO,
    width: BURBUJA,
    height: BURBUJA,
    borderRadius: BURBUJA / 2,
    backgroundColor: colores.superficie,
    borderWidth: 2,
    borderColor: colores.acento,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: colores.acento,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  opcion: { position: 'absolute' },
  circulo: { backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.borde, alignItems: 'center', justifyContent: 'center' },
});
