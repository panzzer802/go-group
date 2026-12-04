import type { ReactNode } from 'react';
import { Pressable, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptica } from '../../hooks/haptica';
import { resortes } from '../../theme';

/**
 * Retraso antes de reaccionar al toque. Si en ese tiempo el dedo empieza a hacer scroll,
 * el toque se cancela y la tarjeta ni se encoge ni vibra (antes vibraba en cada scroll).
 */
const RETRASO_TOQUE = 90;

/** Área táctil mínima (dp). Se crece la caja real: en Android `hitSlop` se recorta al contenedor. */
const AREA_MINIMA = 44;

export interface PresionableProps extends Omit<PressableProps, 'style' | 'children'> {
  children: ReactNode;
  /** Escala al presionar (0.98 = se encoge 2 %). */
  escala?: number;
  /** Vibración ligera cuando el toque se confirma (onPress). */
  vibrar?: boolean;
  /** Clases del contenedor visible (lo que se escala). */
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Base de todo lo que se presiona: escala sutil con resorte en el hilo de UI y vibración
 * ligera SOLO cuando el toque se confirma (onPress), nunca al empezar un scroll.
 */
export function Presionable({
  children,
  escala = 0.98,
  vibrar = true,
  className = '',
  style,
  onPressIn,
  onPressOut,
  onPress,
  ...props
}: PresionableProps) {
  const s = useSharedValue(1);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));

  // `className` se aplica a la vista interior; el ancho flexible lo necesita la exterior.
  const flexible = /(^|\s)flex-1(\s|$)/.test(className);
  const completo = /(^|\s)w-full(\s|$)/.test(className);

  return (
    <Pressable
      unstable_pressDelay={RETRASO_TOQUE}
      style={[{ minHeight: AREA_MINIMA, minWidth: AREA_MINIMA, justifyContent: 'center' }, flexible && { flex: 1 }, completo && { width: '100%' }]}
      {...props}
      onPressIn={(e) => {
        s.value = withSpring(escala, resortes.presion);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        s.value = withSpring(1, resortes.presion);
        onPressOut?.(e);
      }}
      onPress={
        onPress
          ? (e) => {
              if (vibrar) haptica.ligera();
              onPress(e);
            }
          : undefined
      }
    >
      <Animated.View style={[estilo, style]}>
        <View className={flexible ? className.replace(/(^|\s)flex-1(?=\s|$)/, '$1') : className}>{children}</View>
      </Animated.View>
    </Pressable>
  );
}
