import { memo } from 'react';
import { View } from 'react-native';

import { colores } from '../../theme';
import { AvatarAnimal } from './AvatarAnimal';

/** Nombre de la mascota del asistente con IA. */
export const NOMBRE_MASCOTA = 'Gogo';

/**
 * Gogo, la mascota del asistente: el zorro del sistema de avatares en un círculo con borde de
 * acento. Aparece en la burbuja de Inicio y en el asistente como quien responde.
 */
export const Gogo = memo(function Gogo({ tamano = 40, borde = true }: { tamano?: number; borde?: boolean }) {
  return (
    <View
      accessibilityLabel={NOMBRE_MASCOTA}
      style={{
        width: tamano,
        height: tamano,
        borderRadius: tamano / 2,
        backgroundColor: colores.superficie,
        borderWidth: borde ? 1.5 : 0,
        borderColor: colores.acento,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <AvatarAnimal animal="zorro" tamano={tamano * 0.92} />
    </View>
  );
});
