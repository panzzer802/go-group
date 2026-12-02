import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import type { TextStyle } from 'react-native';

/** Fuentes que se cargan con expo-font en App.tsx: una sola familia, 3 pesos. */
export const FUENTES = {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
};

/** Familias para estilos en línea (los mismos nombres que tailwind.config.js). */
export const familias = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
} as const;

export type Peso = keyof typeof familias;

/**
 * Escala tipográfica (tamaño/interlínea en dp). La jerarquía se logra con tamaño y peso,
 * no con colores ni adornos.
 */
export const tipografia = {
  display: { fontSize: 28, lineHeight: 34, letterSpacing: -0.5, peso: 'semibold' },
  titulo: { fontSize: 20, lineHeight: 26, letterSpacing: -0.2, peso: 'semibold' },
  subtitulo: { fontSize: 16, lineHeight: 22, letterSpacing: 0, peso: 'medium' },
  cuerpo: { fontSize: 15, lineHeight: 22, letterSpacing: 0, peso: 'regular' },
  secundario: { fontSize: 13, lineHeight: 18, letterSpacing: 0, peso: 'regular' },
  etiqueta: { fontSize: 12, lineHeight: 16, letterSpacing: 0.5, peso: 'medium' },
} as const satisfies Record<string, Pick<TextStyle, 'fontSize' | 'lineHeight' | 'letterSpacing'> & { peso: Peso }>;

export type VarianteTexto = keyof typeof tipografia;

/**
 * Tope del escalado de letra del sistema. Samsung suele venir con la letra al 110–130 %:
 * se respeta la accesibilidad, pero sin que el texto rompa botones y tarjetas.
 */
export const MAX_ESCALA_LETRA = 1.3;
