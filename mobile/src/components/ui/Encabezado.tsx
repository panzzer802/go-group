import { ArrowLeft, X } from './iconos';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { colores, TRAZO_ICONO } from '../../theme';
import { BotonIcono } from './BotonIcono';
import { Texto } from './Texto';

interface Props {
  titulo: string;
  onAtras?: () => void;
  /** 'atras' (flecha) para pilas; 'cerrar' (X) para modales. */
  tipoAtras?: 'atras' | 'cerrar';
  derecha?: ReactNode;
}

/** Encabezado simple para pantallas de formulario (las pilas usan headerShown: false). */
export function Encabezado({ titulo, onAtras, tipoAtras = 'atras', derecha }: Props) {
  const Icono = tipoAtras === 'cerrar' ? X : ArrowLeft;
  return (
    <View className="h-14 flex-row items-center px-3">
      <View className="w-11">
        {onAtras ? (
          <BotonIcono onPress={onAtras} etiqueta={tipoAtras === 'cerrar' ? 'Cerrar' : 'Regresar'}>
            <Icono size={22} color={colores.texto} strokeWidth={TRAZO_ICONO} />
          </BotonIcono>
        ) : null}
      </View>
      <Texto variante="subtitulo" peso="semibold" className="flex-1 text-center" numberOfLines={1}>
        {titulo}
      </Texto>
      <View className="w-11 items-end">{derecha}</View>
    </View>
  );
}
