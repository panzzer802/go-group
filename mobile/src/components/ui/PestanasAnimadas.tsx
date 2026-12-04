import type { LucideIcon } from './iconos';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptica } from '../../hooks/haptica';
import { colores, resortes, TRAZO_ICONO } from '../../theme';
import { Texto } from './Texto';

export interface OpcionPestana<T extends string> {
  valor: T;
  etiqueta: string;
  icono?: LucideIcon;
}

interface Props<T extends string> {
  opciones: OpcionPestana<T>[];
  valor: T;
  onCambiar: (valor: T) => void;
  deshabilitado?: boolean;
  /** 'segmento' = selector con fondo que se desliza; 'subrayado' = línea inferior (pestañas). */
  estilo?: 'segmento' | 'subrayado';
}

/**
 * Pestañas o selector con un indicador que se desliza: se mide el ancho del contenedor,
 * cada opción ocupa ancho / n, y el indicador anima translateX = índice × anchoOpción con withSpring.
 */
export function PestanasAnimadas<T extends string>({ opciones, valor, onCambiar, deshabilitado, estilo = 'segmento' }: Props<T>) {
  const [ancho, setAncho] = useState(0);
  const segmento = estilo === 'segmento';
  const anchoOpcion = opciones.length ? ancho / opciones.length : 0;
  const indice = Math.max(0, opciones.findIndex((o) => o.valor === valor));
  const x = useSharedValue(0);

  useEffect(() => {
    x.value = withSpring(indice * anchoOpcion, resortes.indicador);
  }, [indice, anchoOpcion, x]);

  const estiloIndicador = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      onLayout={(e) => setAncho(e.nativeEvent.layout.width - (segmento ? 8 : 0))}
      className={segmento ? 'flex-row rounded-xl border border-borde bg-superficie p-1' : 'flex-row border-b border-borde'}
      style={{ opacity: deshabilitado ? 0.5 : 1 }}
      accessibilityRole="tablist"
    >
      {anchoOpcion > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            segmento
              ? { position: 'absolute', top: 4, bottom: 4, left: 4, width: anchoOpcion, borderRadius: 8, backgroundColor: colores.borde }
              : { position: 'absolute', bottom: -1, left: 0, width: anchoOpcion, height: 2, backgroundColor: colores.acento },
            estiloIndicador,
          ]}
        />
      )}
      {opciones.map((o) => {
        const activa = o.valor === valor;
        const Icono = o.icono;
        const color = activa ? colores.texto : colores.texto2;
        return (
          <Pressable
            key={o.valor}
            disabled={deshabilitado}
            onPress={() => {
              if (activa) return;
              haptica.seleccion();
              onCambiar(o.valor);
            }}
            className={`flex-1 flex-row items-center justify-center gap-2 ${segmento ? 'h-11' : 'h-12'}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: activa }}
          >
            {Icono ? <Icono size={16} color={color} strokeWidth={TRAZO_ICONO} /> : null}
            <Texto peso={activa ? 'semibold' : 'medium'} style={{ color }} numberOfLines={1}>
              {o.etiqueta}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}
