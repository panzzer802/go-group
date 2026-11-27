import { Easing, FadeInDown, type WithSpringConfig, type WithTimingConfig } from 'react-native-reanimated';

/**
 * Constantes de animación de GO-GROUP.
 * Regla: duraciones de 200 a 400 ms y resortes naturales (nada lento ni exagerado).
 */
export const duraciones = {
  rapida: 200,
  normal: 300,
  lenta: 400,
} as const;

/** Retraso entre elementos de una cascada (equivale a staggerChildren). */
export const PASO_CASCADA = 60;

export const resortes = {
  /** Botones y tarjetas al presionar. */
  presion: { damping: 15, stiffness: 400, mass: 0.6 } satisfies WithSpringConfig,
  /** Indicadores que se deslizan (tabs, selector). */
  indicador: { damping: 30, stiffness: 400 } satisfies WithSpringConfig,
  /** Hojas inferiores que suben. */
  hoja: { damping: 28, stiffness: 260 } satisfies WithSpringConfig,
  /** Letras y elementos que "rebotan" al entrar. */
  entrada: { damping: 20, stiffness: 300 } satisfies WithSpringConfig,
};

export const curvas = {
  salida: { duration: duraciones.normal, easing: Easing.out(Easing.cubic) } satisfies WithTimingConfig,
  lineal: (duration: number): WithTimingConfig => ({ duration, easing: Easing.linear }),
  respirar: (duration: number): WithTimingConfig => ({ duration, easing: Easing.inOut(Easing.sin) }),
};

/**
 * Entrada en cascada desde abajo para el elemento número `i` de una pantalla
 * (equivale a staggerChildren + initial/animate del prototipo).
 * Reanimated la omite si el sistema tiene "Reducir movimiento".
 */
export const entradaCascada = (i: number, base = 150) =>
  FadeInDown.delay(base + i * PASO_CASCADA)
    .springify()
    .damping(resortes.entrada.damping)
    .stiffness(resortes.entrada.stiffness);
