import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptica } from '../../hooks/haptica';
import { resortes } from '../../theme';
import { Texto } from './Texto';

export interface OpcionPestana<T extends string> {
  valor: T;
  etiqueta: string;
  icono?: string;
}

interface Props<T extends string> {
  opciones: OpcionPestana<T>[];
  valor: T;
  onCambiar: (valor: T) => void;
  deshabilitado?: boolean;
  /** 'segmento' = píldora que se desliza (selector); 'subrayado' = línea inferior (pestañas). */
  estilo?: 'segmento' | 'subrayado';
}

/**
 * Pestañas o selector con un indicador que se desliza (equivale a layoutId del prototipo):
 * se mide el ancho del contenedor, cada opción ocupa ancho / n, y el indicador anima
 * translateX = índice × anchoOpción con withSpring.
 */
export function PestanasAnimadas<T extends string>({ opciones, valor, onCambiar, deshabilitado, estilo = 'segmento' }: Props<T>) {
  const [ancho, setAncho] = useState(0);
  const anchoOpcion = opciones.length ? ancho / opciones.length : 0;
  const indice = Math.max(0, opciones.findIndex((o) => o.valor === valor));
  const x = useSharedValue(0);

  useEffect(() => {
    x.value = withSpring(indice * anchoOpcion, resortes.indicador);
  }, [indice, anchoOpcion, x]);

  const estiloIndicador = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const segmento = estilo === 'segmento';

  return (
    <View
      onLayout={(e) => setAncho(e.nativeEvent.layout.width - (segmento ? 8 : 0))}
      className={segmento ? 'flex-row rounded-2xl border border-white/15 bg-white/10 p-1' : 'flex-row border-b border-white/10'}
      style={{ opacity: deshabilitado ? 0.5 : 1 }}
      accessibilityRole="tablist"
    >
      {anchoOpcion > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            segmento
              ? { position: 'absolute', top: 4, bottom: 4, left: 4, width: anchoOpcion, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.18)' }
              : { position: 'absolute', bottom: -1, left: anchoOpcion * 0.2, width: anchoOpcion * 0.6, height: 3, borderRadius: 2, backgroundColor: '#fb923c' },
            estiloIndicador,
          ]}
        />
      )}
      {opciones.map((o) => {
        const activa = o.valor === valor;
        return (
          <Pressable
            key={o.valor}
            disabled={deshabilitado}
            onPress={() => {
              if (activa) return;
              haptica.seleccion();
              onCambiar(o.valor);
            }}
            className={`flex-1 flex-row items-center justify-center gap-1.5 ${segmento ? 'h-11' : 'h-12'}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: activa }}
          >
            {o.icono ? <Texto className="text-base">{o.icono}</Texto> : null}
            <Texto peso={activa ? 'bold' : 'medium'} className={`text-sm ${activa ? 'text-white' : 'text-white/50'}`}>
              {o.etiqueta}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}
