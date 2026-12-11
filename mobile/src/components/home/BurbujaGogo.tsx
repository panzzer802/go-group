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
/** Alto de la barra de pestañas sin el área segura (TabBarAnimada). */
const ALTO_BARRA = 62;
const MARGEN_DERECHA = 20;
const MARGEN_ABAJO = 16;
/** Separación vertical entre opciones de la columna. */
const PASO = 68;
/**
 * Zona de la esquina inferior derecha que contiene la columna completa. En Android una vista no recibe
 * toques fuera de los límites de su padre, por eso las opciones no pueden salirse de aquí.
 */
const ANCHO_ZONA = 280;
const ALTO_ZONA = MARGEN_ABAJO + BURBUJA + PASO * 3 + 24;

interface Opcion {
  clave: string;
  etiqueta: string;
  tamano: number;
  icono?: LucideIcon;
  onPress: () => void;
}

/**
 * Una opción de la columna: sube desde la burbuja hasta su lugar (la primera queda más cerca) con
 * un pequeño retraso por orden. El círculo queda centrado sobre la burbuja y la etiqueta a su izquierda.
 */
function OpcionColumna({ o, i, p, onElegir }: { o: Opcion; i: number; p: SharedValue<number>; onElegir: (o: Opcion) => void }) {
  const distancia = BURBUJA / 2 + PASO * (i + 1) - PASO / 2 + 6;
  const estilo = useAnimatedStyle(() => {
    const t = interpolate(p.value, [i * 0.12, 0.76 + i * 0.12], [0, 1], Extrapolation.CLAMP);
    return { opacity: t, transform: [{ translateY: -distancia * t }, { scale: 0.5 + 0.5 * t }] };
  });
  const Icono = o.icono;
  return (
    <Animated.View
      style={[styles.opcion, { right: MARGEN_DERECHA + (BURBUJA - o.tamano) / 2, bottom: MARGEN_ABAJO + (BURBUJA - o.tamano) / 2 }, estilo]}
    >
      <Pressable onPress={() => onElegir(o)} accessibilityRole="button" accessibilityLabel={o.etiqueta} hitSlop={6} style={styles.fila}>
        <View style={styles.etiqueta}>
          <Texto peso="semibold" style={{ fontSize: 13 }} numberOfLines={1}>
            {o.etiqueta}
          </Texto>
        </View>
        {Icono ? (
          <View style={[styles.circulo, { width: o.tamano, height: o.tamano, borderRadius: o.tamano / 2 }]}>
            <Icono size={22} color={colores.texto} strokeWidth={TRAZO_ICONO} />
          </View>
        ) : (
          <Gogo tamano={o.tamano} />
        )}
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
 * Burbuja flotante de Inicio con Gogo. Al tocarla salen hacia arriba, en columna, el Asistente (el más
 * grande), el Convertidor y la Ruleta; se cierra al tocar fuera, al elegir una opción o con "atrás".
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
    { clave: 'asistente', etiqueta: `Asistente ${NOMBRE_MASCOTA}`, tamano: 56, onPress: onAsistente },
    { clave: 'convertidor', etiqueta: 'Convertidor', tamano: 48, icono: Coins, onPress: onConvertidor },
    { clave: 'ruleta', etiqueta: 'Ruleta', tamano: 48, icono: Dices, onPress: onRuleta },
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
            <OpcionColumna key={o.clave} o={o} i={i} p={p} onElegir={elegir} />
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
  zona: { position: 'absolute', right: 0, width: ANCHO_ZONA, height: ALTO_ZONA },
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
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  etiqueta: {
    backgroundColor: colores.superficie,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colores.borde,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  circulo: { backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.borde, alignItems: 'center', justifyContent: 'center' },
});
