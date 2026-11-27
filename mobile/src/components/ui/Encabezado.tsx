import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Presionable } from './Presionable';
import { Texto } from './Texto';

interface Props {
  titulo: string;
  onAtras?: () => void;
  /** Ícono del botón izquierdo: ← para pilas, ✕ para modales. */
  iconoAtras?: '←' | '✕';
  derecha?: ReactNode;
}

/** Encabezado simple para pantallas de formulario (las pilas usan headerShown: false). */
export function Encabezado({ titulo, onAtras, iconoAtras = '←', derecha }: Props) {
  return (
    <View className="h-14 flex-row items-center px-4">
      <View className="w-11">
        {onAtras ? (
          <Presionable
            onPress={onAtras}
            accessibilityRole="button"
            accessibilityLabel={iconoAtras === '✕' ? 'Cerrar' : 'Regresar'}
            hitSlop={8}
            className="h-10 w-10 items-center justify-center rounded-full bg-white/10"
          >
            <Texto peso="bold" className="text-lg">
              {iconoAtras}
            </Texto>
          </Presionable>
        ) : null}
      </View>
      <Texto peso="bold" className="flex-1 text-center text-base" numberOfLines={1}>
        {titulo}
      </Texto>
      <View className="w-11 items-end">{derecha}</View>
    </View>
  );
}
