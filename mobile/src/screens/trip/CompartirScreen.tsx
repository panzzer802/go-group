import { View } from 'react-native';

import { Invitacion } from '../../components/trip/Invitacion';
import { HojaInferior, Texto } from '../../components/ui';
import { useViaje } from '../../hooks/useViajes';
import type { PantallaViaje } from '../../navigation/tipos';

/** Hoja "Compartir" del detalle del viaje: el código de invitación con su QR y el botón para enviarlo. */
export function CompartirScreen({ navigation, route }: PantallaViaje<'Compartir'>) {
  const viaje = useViaje(route.params.viajeId);
  const v = viaje.data;
  return (
    <HojaInferior titulo="Invitar al viaje" onCerrada={() => navigation.goBack()}>
      <Texto variante="secundario" className="mb-4" numberOfLines={1}>
        {v?.nombre ?? ' '}
      </Texto>
      <View>
        {v?.codigoInvitacion ? (
          <Invitacion viaje={v} codigo={v.codigoInvitacion} />
        ) : (
          <Texto variante="secundario">Este viaje no tiene código de invitación.</Texto>
        )}
      </View>
    </HojaInferior>
  );
}
