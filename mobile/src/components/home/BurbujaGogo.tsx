import { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptica } from '../../hooks/haptica';
import { colores, TRAZO_ICONO } from '../../theme';
import { Gogo, NOMBRE_MASCOTA } from '../ui/Gogo';
import { Coins, Dices, X, type LucideIcon } from '../ui/iconos';
import { Texto } from '../ui/Texto';

const BURBUJA = 64;
const CIRCULO = 48;
/** Alto de la barra de pestañas sin el área segura (TabBarAnimada). */
const ALTO_BARRA = 62;
const COLOR_OPACO = '#16161A';

interface Props {
  onAsistente: () => void;
  onConvertidor: () => void;
  onRuleta: () => void;
}

/**
 * Burbuja flotante de Inicio con Gogo. Un solo contenedor absoluto (abajo a la derecha, encima de la
 * barra de pestañas) con todo en flujo normal: primero las opciones (Ruleta, Convertidor, Asistente
 * Gogo) y al final el botón del zorro, así las opciones quedan justo encima del botón y alineadas a
 * su borde derecho. El backdrop va antes del contenedor y cierra al tocar. Todo con style.
 */
export function BurbujaGogo({ onAsistente, onConvertidor, onRuleta }: Props) {
  const { bottom } = useSafeAreaInsets();
  const [abierta, setAbierta] = useState(false);
  const p = useSharedValue(0);

  useEffect(() => {
    p.value = withTiming(abierta ? 1 : 0, { duration: 180 });
  }, [abierta, p]);

  useEffect(() => {
    if (!abierta) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setAbierta(false);
      return true;
    });
    return () => sub.remove();
  }, [abierta]);

  const elegir = (accion: () => void) => {
    haptica.seleccion();
    setAbierta(false);
    accion();
  };

  const estiloOpciones = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: (1 - p.value) * 12 }] }));

  const opciones: { clave: string; etiqueta: string; icono?: LucideIcon; accion: () => void }[] = [
    { clave: 'ruleta', etiqueta: 'Ruleta', icono: Dices, accion: onRuleta },
    { clave: 'convertidor', etiqueta: 'Convertidor', icono: Coins, accion: onConvertidor },
    { clave: 'asistente', etiqueta: `Asistente ${NOMBRE_MASCOTA}`, accion: onAsistente },
  ];

  return (
    <>
      {abierta ? (
        <Pressable style={[StyleSheet.absoluteFill, styles.fondo]} onPress={() => setAbierta(false)} accessibilityRole="button" accessibilityLabel="Cerrar el menú" />
      ) : null}

      <View style={[styles.contenedor, { bottom: ALTO_BARRA + Math.max(bottom, 8) + 16 }]} pointerEvents="box-none">
        {abierta ? (
          <Animated.View style={[styles.opciones, estiloOpciones]}>
            {opciones.map((o) => {
              const Icono = o.icono;
              return (
                <Pressable key={o.clave} onPress={() => elegir(o.accion)} accessibilityRole="button" accessibilityLabel={o.etiqueta} style={styles.fila}>
                  <View style={styles.pildora}>
                    <Texto peso="semibold" style={{ fontSize: 14, color: colores.texto }} numberOfLines={1}>
                      {o.etiqueta}
                    </Texto>
                  </View>
                  {/* Caja del ancho del botón: el círculo queda centrado con el zorro. */}
                  <View style={styles.cajaCirculo}>
                    <View style={styles.circulo}>
                      {Icono ? <Icono size={22} color={colores.texto} strokeWidth={TRAZO_ICONO} /> : <Gogo tamano={CIRCULO - 4} borde={false} />}
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </Animated.View>
        ) : null}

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
          {abierta ? <X size={26} color={colores.texto} strokeWidth={TRAZO_ICONO} /> : <Gogo tamano={BURBUJA - 6} borde={false} />}
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  fondo: { backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 40, elevation: 40 },
  contenedor: { position: 'absolute', right: 20, alignItems: 'flex-end', zIndex: 50, elevation: 50 },
  opciones: { alignItems: 'flex-end', gap: 12, marginBottom: 16 },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10 },
  pildora: {
    backgroundColor: COLOR_OPACO,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colores.borde,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  cajaCirculo: { width: BURBUJA, alignItems: 'center' },
  circulo: {
    width: CIRCULO,
    height: CIRCULO,
    borderRadius: CIRCULO / 2,
    backgroundColor: COLOR_OPACO,
    borderWidth: 1,
    borderColor: colores.acento,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  burbuja: {
    width: BURBUJA,
    height: BURBUJA,
    borderRadius: BURBUJA / 2,
    backgroundColor: COLOR_OPACO,
    borderWidth: 2,
    borderColor: colores.acento,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colores.acento,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
});
