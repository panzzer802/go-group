import { memo } from 'react';
import { Image, View } from 'react-native';

import { AVATARES, claveAvatar, colores } from '../../theme';
import { AccesoriosAvatar } from './AccesoriosAvatar';
import { AvatarAnimal } from './AvatarAnimal';

interface Props {
  animal?: string | null;
  fotoUrl?: string | null;
  /** Accesorios del avatar (solo se dibujan sobre el animal, no sobre una foto). */
  accesorios?: readonly string[] | null;
  tamano?: number;
  /** Marca el avatar como elegido (borde del color de acento). */
  elegido?: boolean;
}

/** Avatar circular: foto propia o ilustración del animal sobre un círculo neutro con borde fino. */
export const Avatar = memo(function Avatar({ animal, fotoUrl, accesorios, tamano = 40, elegido = false }: Props) {
  const clave = claveAvatar(animal);
  return (
    <View
      style={{
        width: tamano,
        height: tamano,
        borderRadius: tamano / 2,
        borderWidth: elegido ? 2 : 1,
        borderColor: elegido ? colores.acento : colores.borde,
        backgroundColor: '#1C1C20',
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      accessibilityLabel={`Avatar ${AVATARES[clave].nombre}`}
    >
      {fotoUrl ? (
        <Image source={{ uri: fotoUrl }} style={{ width: '100%', height: '100%' }} />
      ) : (
        <>
          <AvatarAnimal animal={clave} tamano={tamano * 0.92} />
          {accesorios?.length ? <AccesoriosAvatar accesorios={accesorios} tamano={tamano * 0.92} /> : null}
        </>
      )}
    </View>
  );
});
