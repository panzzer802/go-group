import type { ReactNode } from 'react';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

interface Props {
  children: ReactNode;
  /** Bordes con área segura (por defecto, arriba). */
  bordes?: Edge[];
  className?: string;
}

/**
 * Fondo sólido de todas las pantallas, con área segura (notch, barra de estado y gestos).
 * Si className trae otro color (p. ej. bg-black en Inicio), ese reemplaza al de siempre.
 */
export function Fondo({ children, bordes = ['top'], className = '' }: Props) {
  const color = /(^|\s)bg-/.test(className) ? '' : 'bg-fondo';
  return (
    <SafeAreaView edges={bordes} className={`flex-1 ${color} ${className}`}>
      {children}
    </SafeAreaView>
  );
}
