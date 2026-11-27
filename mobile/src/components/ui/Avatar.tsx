import { Image, View } from 'react-native';

import { obtenerAvatar } from '../../theme';
import { Texto } from './Texto';

interface Props {
  animal?: string | null;
  fotoUrl?: string | null;
  tamano?: number;
  /** Grosor del anillo de color. */
  anillo?: number;
}

/** Avatar circular: foto propia o animal predeterminado, con anillo de color. */
export function Avatar({ animal, fotoUrl, tamano = 40, anillo = 2 }: Props) {
  const a = obtenerAvatar(animal);
  return (
    <View
      style={{
        width: tamano,
        height: tamano,
        borderRadius: tamano / 2,
        borderWidth: anillo,
        borderColor: a.anillo,
        backgroundColor: a.fondo,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      accessibilityLabel={`Avatar ${a.nombre}`}
    >
      {fotoUrl ? (
        <Image source={{ uri: fotoUrl }} style={{ width: '100%', height: '100%' }} />
      ) : (
        <Texto style={{ fontSize: tamano * 0.52, lineHeight: tamano * 0.68 }}>{a.emoji}</Texto>
      )}
    </View>
  );
}
