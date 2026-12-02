import type { ReactNode } from 'react';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

interface Props {
  children: ReactNode;
  /** Bordes con área segura (por defecto, arriba). */
  bordes?: Edge[];
  className?: string;
}

/** Fondo sólido de todas las pantallas, con área segura (notch, barra de estado y gestos). */
export function Fondo({ children, bordes = ['top'], className = '' }: Props) {
  return (
    <SafeAreaView edges={bordes} className={`flex-1 bg-fondo ${className}`}>
      {children}
    </SafeAreaView>
  );
}
