import type { MotiTransitionProp } from 'moti';

/**
 * Moti 0.30 declara sus tipos contra Reanimated 3; con Reanimated 4 el tipo de
 * `transition` marca error aunque en ejecución funciona igual (Moti solo usa
 * withTiming/withSpring/withDelay/withRepeat, que siguen existiendo).
 * Este helper concentra el ajuste de tipos en un solo lugar.
 */
export function transicion(config: {
  type?: 'timing' | 'spring';
  duration?: number;
  delay?: number;
  damping?: number;
  stiffness?: number;
  mass?: number;
  loop?: boolean;
  repeatReverse?: boolean;
}): MotiTransitionProp {
  return config as unknown as MotiTransitionProp;
}
