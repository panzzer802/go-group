import { Easing, FadeIn, type WithSpringConfig, type WithTimingConfig } from 'react-native-reanimated';

/**
 * Constantes de animación de GO-GROUP.
 * Regla: animaciones sutiles y con propósito (feedback al tocar, transiciones, el planeta),
 * de 200 a 400 ms y sin rebotes exagerados. Todo corre en el hilo de UI con Reanimated.
 */
export const duraciones = {
  rapida: 200,
  normal: 300,
  lenta: 400,
} as const;

export const resortes = {
  /** Botones y tarjetas al presionar (sin rebote visible). */
  presion: { damping: 20, stiffness: 400, mass: 0.6 } satisfies WithSpringConfig,
  /** Indicadores que se deslizan (pestañas, selector). */
  indicador: { damping: 30, stiffness: 400 } satisfies WithSpringConfig,
  /** Hojas inferiores que suben. */
  hoja: { damping: 30, stiffness: 280 } satisfies WithSpringConfig,
};

export const curvas = {
  salida: { duration: duraciones.normal, easing: Easing.out(Easing.cubic) } satisfies WithTimingConfig,
  lineal: (duration: number): WithTimingConfig => ({ duration, easing: Easing.linear }),
};

/**
 * Entrada de un bloque al montar la pantalla: solo desvanecimiento (300 ms).
 * Reanimated la omite si el sistema tiene "Reducir movimiento".
 */
export const entrada = (retraso = 0) => FadeIn.duration(duraciones.normal).delay(retraso);
