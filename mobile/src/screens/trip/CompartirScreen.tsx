import { ScrollView } from 'react-native';

import { Invitacion } from '../../components/trip/Invitacion';
import { HojaInferior, Texto } from '../../components/ui';
import { useViaje } from '../../hooks/useViajes';
import type { PantallaViaje } from '../../navigation/tipos';

/** Hoja "Compartir" del detalle del viaje: el código de invitación con su QR y el botón para enviarlo. */
export function CompartirScreen({ navigation, route }: PantallaViaje<'Compartir'>) {
  const viaje = useViaje(route.params.viajeId);
  const v = viaje.data;
  return (
    <HojaInferior onCerrada={() => navigation.goBack()}>
      <Texto variante="titulo">Invitar al viaje</Texto>
      <Texto variante="secundario" className="mb-4 mt-1" numberOfLines={1}>
        {v?.nombre ?? ' '}
      </Texto>
      <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} showsVerticalScrollIndicator={false}>
        {v?.codigoInvitacion ? (
          <Invitacion viaje={v} codigo={v.codigoInvitacion} />
        ) : (
          <Texto variante="secundario">Este viaje no tiene código de invitación.</Texto>
        )}
      </ScrollView>
    </HojaInferior>
  );
}
