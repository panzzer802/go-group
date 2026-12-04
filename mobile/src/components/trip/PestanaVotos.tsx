import { useNavigation } from '@react-navigation/native';
import { View } from 'react-native';

import { useVotaciones } from '../../hooks/useVotaciones';
import type { ViajeDetalle } from '../../types/dtos';
import { fallaDePantalla } from '../../utils/errores';
import { BotonAnimado, EstadoVacio, Skeleton, Texto } from '../ui';
import { ChevronRight, Plus, Vote, WifiOff } from '../ui/iconos';
import { TarjetaVotacion } from './TarjetaVotacion';

/**
 * Pestaña Votos del detalle (RF-12): las votaciones abiertas y el acceso a todas. La lista
 * completa vive en su propia pantalla con FlatList (aquí no se anida una lista virtualizada).
 */
export function PestanaVotos({ viaje }: { viaje: ViajeDetalle }) {
  const navigation = useNavigation();
  const votaciones = useVotaciones(viaje.id);
  const soyOrganizador = viaje.miRol === 'Organizador';
  const ir = (screen: 'Votaciones' | 'FormularioVotacion') => navigation.navigate('Viaje', { screen, params: { viajeId: viaje.id } });
  const ruleta = (opciones: string[]) => navigation.navigate('Ruleta', { opciones });

  if (votaciones.isPending) {
    return (
      <View className="gap-3" accessibilityLabel="Cargando las votaciones">
        <Skeleton alto={160} redondeo={12} />
      </View>
    );
  }
  if (fallaDePantalla(votaciones)) {
    return <EstadoVacio icono={WifiOff} titulo="No se pudieron cargar las votaciones" descripcion={votaciones.error.message} accion={{ titulo: 'Reintentar', onPress: () => votaciones.refetch() }} />;
  }

  const todas = votaciones.data;
  const abiertas = todas.filter((v) => v.abierta).slice(0, 3);
  const nueva = soyOrganizador ? <BotonAnimado titulo="Nueva votación" icono={Plus} onPress={() => ir('FormularioVotacion')} /> : null;

  if (todas.length === 0) {
    return (
      <View className="gap-4">
        <EstadoVacio icono={Vote} titulo="Aún no hay votaciones" descripcion={soyOrganizador ? 'Crea la primera para decidir entre todos.' : 'Cuando el organizador cree una, aparecerá aquí.'} />
        {nueva}
      </View>
    );
  }

  return (
    <View className="gap-3">
      {abiertas.length === 0 ? (
        <Texto variante="secundario">No hay votaciones abiertas.</Texto>
      ) : (
        abiertas.map((v) => <TarjetaVotacion key={v.id} v={v} soyOrganizador={soyOrganizador} onRuleta={ruleta} />)
      )}
      <BotonAnimado titulo={`Ver todas (${todas.length})`} icono={ChevronRight} variante="secundario" onPress={() => ir('Votaciones')} />
      {nueva}
    </View>
  );
}
