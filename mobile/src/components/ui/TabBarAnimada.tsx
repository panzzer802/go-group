import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { haptica } from '../../hooks/haptica';
import { resortes } from '../../theme';
import { Texto } from './Texto';

type NombreIcono = 'Inicio' | 'Explorar' | 'Perfil';

function Icono({ nombre, activo }: { nombre: string; activo: boolean }) {
  const color = activo ? '#ffffff' : 'rgba(255,255,255,0.5)';
  const props = { stroke: color, strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      {(nombre as NombreIcono) === 'Inicio' && (
        <Path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" {...props} />
      )}
      {(nombre as NombreIcono) === 'Explorar' && (
        <>
          <Circle cx={12} cy={12} r={9} {...props} />
          <Path d="m15.5 8.5-2 5-5 2 2-5z" {...props} />
        </>
      )}
      {(nombre as NombreIcono) === 'Perfil' && (
        <>
          <Circle cx={12} cy={8} r={4} {...props} />
          <Path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" {...props} />
        </>
      )}
    </Svg>
  );
}

/**
 * Barra de pestañas inferior personalizada (reemplaza la de React Navigation):
 * fondo con blur y un indicador tipo píldora que se desliza con withSpring hasta la pestaña activa.
 */
export function TabBarAnimada({ state, descriptors, navigation }: BottomTabBarProps) {
  const { bottom } = useSafeAreaInsets();
  const [ancho, setAncho] = useState(0);
  const anchoTab = state.routes.length ? ancho / state.routes.length : 0;
  const x = useSharedValue(0);

  useEffect(() => {
    x.value = withSpring(state.index * anchoTab, resortes.indicador);
  }, [state.index, anchoTab, x]);

  const estiloIndicador = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View style={[styles.barra, { paddingBottom: Math.max(bottom, 10) }]}>
      <BlurView
        intensity={40}
        tint="dark"
        experimentalBlurMethod={Platform.OS === 'android' ? 'dimezisBlurView' : undefined}
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(2,6,23,0.72)' }]} />
      <View className="flex-row px-4 pt-2" onLayout={(e) => setAncho(e.nativeEvent.layout.width - 32)}>
        {anchoTab > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              { position: 'absolute', left: 16 + anchoTab * 0.15, top: 8, bottom: 0, width: anchoTab * 0.7, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.10)' },
              estiloIndicador,
            ]}
          />
        )}
        {state.routes.map((ruta, i) => {
          const activa = state.index === i;
          const { options } = descriptors[ruta.key];
          const etiqueta = (options.title ?? ruta.name) as string;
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
              className="flex-1 items-center gap-0.5 py-1.5"
            >
              <Icono nombre={ruta.name} activo={activa} />
              <Texto peso={activa ? 'semibold' : 'regular'} className={`text-[11px] ${activa ? 'text-white' : 'text-white/50'}`}>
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
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
});
