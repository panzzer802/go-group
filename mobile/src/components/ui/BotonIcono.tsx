import type { ReactNode } from 'react';

import { Presionable } from './Presionable';

interface Props {
  children: ReactNode;
  onPress: () => void;
  /** Texto para lectores de pantalla (el botón no tiene texto visible). */
  etiqueta: string;
  /** Con borde fino (para botones que flotan sobre contenido). */
  conBorde?: boolean;
  deshabilitado?: boolean;
}

/** Botón redondo de 44 dp que solo muestra un ícono. */
export function BotonIcono({ children, onPress, etiqueta, conBorde = false, deshabilitado = false }: Props) {
  return (
    <Presionable
      onPress={onPress}
      disabled={deshabilitado}
      escala={0.94}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: deshabilitado }}
      className={`h-11 w-11 items-center justify-center rounded-full ${conBorde ? 'border border-borde bg-superficie' : ''}`}
    >
      {children}
    </Presionable>
  );
}
