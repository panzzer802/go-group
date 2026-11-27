import type { ReactNode } from 'react';
import Animated, { FadeInLeft } from 'react-native-reanimated';

import { PASO_CASCADA, resortes } from '../../theme';
import { Presionable } from './Presionable';

interface Props {
  children: ReactNode;
  /** Posición en la lista: define el retraso de la cascada (índice × 60 ms). */
  indice?: number;
  /** Retraso base antes de que empiece la cascada. */
  retrasoBase?: number;
  onPress?: () => void;
  className?: string;
  accessibilityLabel?: string;
}

/**
 * Tarjeta "de vidrio" que entra en cascada desde la izquierda (staggerChildren del
 * prototipo) y se encoge al presionarla.
 */
export function TarjetaAnimada({ children, indice = 0, retrasoBase = 0, onPress, className = '', accessibilityLabel }: Props) {
  return (
    <Animated.View
      entering={FadeInLeft.delay(retrasoBase + indice * PASO_CASCADA * 2)
        .springify()
        .damping(resortes.entrada.damping)
        .stiffness(resortes.entrada.stiffness)}
    >
      <Presionable
        onPress={onPress}
        disabled={!onPress}
        vibrar={Boolean(onPress)}
        escala={0.97}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={accessibilityLabel}
        className={`rounded-3xl border border-white/15 bg-white/10 p-3 ${className}`}
      >
        {children}
      </Presionable>
    </Animated.View>
  );
}
