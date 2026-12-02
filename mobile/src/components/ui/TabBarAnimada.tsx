import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Compass, House, User, type LucideIcon } from './iconos';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptica } from '../../hooks/haptica';
import { colores, resortes, TRAZO_ICONO } from '../../theme';
import { Texto } from './Texto';

const ICONOS: Record<string, LucideIcon> = { Inicio: House, Explorar: Compass, Perfil: User };

/** Se oculta mientras el teclado está abierto (si no, en Android sube y tapa los formularios). */
function useTecladoVisible() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setVisible(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setVisible(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  return visible;
}

/**
 * Barra de pestañas inferior personalizada: fondo sólido con borde fino (sin blur, que en
 * Android se recalculaba en cada cuadro del scroll) y una línea de acento que se desliza
 * con withSpring hasta la pestaña activa.
 */
export function TabBarAnimada({ state, descriptors, navigation }: BottomTabBarProps) {
  const { bottom } = useSafeAreaInsets();
  const teclado = useTecladoVisible();
  const [ancho, setAncho] = useState(0);
  const anchoTab = state.routes.length ? ancho / state.routes.length : 0;
  const x = useSharedValue(0);

  useEffect(() => {
    x.value = withSpring(state.index * anchoTab, resortes.indicador);
  }, [state.index, anchoTab, x]);

  const estiloIndicador = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  if (teclado) return null;

  return (
    <View style={[styles.barra, { paddingBottom: Math.max(bottom, 8) }]}>
      <View className="flex-row" onLayout={(e) => setAncho(e.nativeEvent.layout.width)}>
        {anchoTab > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              { position: 'absolute', top: 0, left: anchoTab * 0.3, width: anchoTab * 0.4, height: 2, borderRadius: 1, backgroundColor: colores.acento },
              estiloIndicador,
            ]}
          />
        )}
        {state.routes.map((ruta, i) => {
          const activa = state.index === i;
          const { options } = descriptors[ruta.key];
          const etiqueta = (options.title ?? ruta.name) as string;
          const Icono = ICONOS[ruta.name] ?? House;
          const color = activa ? colores.texto : colores.texto3;
          return (
            <Pressable
              key={ruta.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: activa }}
              accessibilityLabel={etiqueta}
              onPress={() => {
                const evento = navigation.emit({ type: 'tabPress', target: ruta.key, canPreventDefault: true });
                if (!activa && !evento.defaultPrevented) {
                  haptica.seleccion();
                  navigation.navigate(ruta.name, ruta.params);
                }
              }}
              className="flex-1 items-center gap-1 pb-1 pt-2.5"
            >
              <Icono size={22} color={color} strokeWidth={TRAZO_ICONO} />
              <Texto variante="etiqueta" style={{ color, textTransform: 'none', letterSpacing: 0, fontSize: 11 }}>
                {etiqueta}
              </Texto>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colores.superficie,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colores.borde,
  },
});
