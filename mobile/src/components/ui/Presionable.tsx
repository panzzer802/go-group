import type { ReactNode } from 'react';
import { Pressable, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptica } from '../../hooks/haptica';
import { resortes } from '../../theme';

export interface PresionableProps extends Omit<PressableProps, 'style' | 'children'> {
  children: ReactNode;
  /** Escala al presionar (0.96 = se encoge 4 %). */
  escala?: number;
  /** Vibración ligera al tocar. */
  vibrar?: boolean;
  /** Clases del contenedor visible (lo que se escala). */
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Base de todo lo que se presiona: escala con resorte (withSpring) en el hilo de UI
 * + vibración ligera con expo-haptics. Equivale a whileTap del prototipo web.
 */
export function Presionable({
  children,
  escala = 0.96,
  vibrar = true,
  className = '',
  style,
  onPressIn,
  onPressOut,
  ...props
}: PresionableProps) {
  const s = useSharedValue(1);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));

  return (
    <Pressable
      {...props}
      onPressIn={(e) => {
        s.value = withSpring(escala, resortes.presion);
        if (vibrar) haptica.ligera();
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        s.value = withSpring(1, resortes.presion);
        onPressOut?.(e);
      }}
    >
      <Animated.View style={[estilo, style]}>
        <View className={className}>{children}</View>
      </Animated.View>
    </Pressable>
  );
}
