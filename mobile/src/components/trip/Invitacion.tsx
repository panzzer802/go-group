import * as Linking from 'expo-linking';
import { Share, View } from 'react-native';

import type { ViajeDetalle } from '../../types/dtos';
import { BotonAnimado, CodigoQr, Texto } from '../ui';
import { Share2 } from '../ui/iconos';

export const MAX_INTEGRANTES = 8;

/**
 * Código de invitación con su QR. El QR lleva un enlace que abre GO-GROUP en "Unirme con código"
 * con el código ya escrito (en Expo Go: exp://…/--/unirse; en la app instalada: gogroup://unirse).
 */
export function Invitacion({ viaje, codigo }: { viaje: ViajeDetalle; codigo: string }) {
  const enlace = Linking.createURL('unirse', { queryParams: { codigo } });
  const compartir = () =>
    Share.share({
      message: `Únete a mi viaje "${viaje.nombre}" a ${viaje.destino} en GO-GROUP.\nAbre la app, toca "Unirme con código" y escribe: ${codigo}`,
    });
  return (
    <View className="rounded-xl border border-borde bg-superficie p-4">
      <Texto variante="etiqueta">Código de invitación</Texto>
      <Texto
        peso="semibold"
        className="mb-4 mt-2 text-center"
        style={{ fontSize: 28, lineHeight: 34, letterSpacing: 4 }}
        selectable
        accessibilityLabel={`Código ${codigo.split('').join(' ')}`}
      >
        {codigo}
      </Texto>
      <CodigoQr texto={enlace} tamano={200} etiqueta={`Código QR para unirse al viaje con el código ${codigo}`} />
      <Texto variante="secundario" className="mt-3 text-center">
        {viaje.miembros.length >= MAX_INTEGRANTES ? 'El viaje está lleno.' : 'Escanéalo para unirte con el código ya escrito.'}
      </Texto>
      <BotonAnimado titulo="Compartir código" icono={Share2} variante="secundario" compacto onPress={compartir} className="mt-4" />
    </View>
  );
}

