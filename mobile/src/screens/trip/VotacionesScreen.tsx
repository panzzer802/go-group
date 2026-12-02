import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';

import { TarjetaVotacion } from '../../components/trip/TarjetaVotacion';
import { BotonIcono, Encabezado, EstadoVacio, Fondo, Skeleton } from '../../components/ui';
import { Plus, Vote, WifiOff } from '../../components/ui/iconos';
import { useVotaciones } from '../../hooks/useVotaciones';
import { useViaje } from '../../hooks/useViajes';
import type { PantallaViaje } from '../../navigation/tipos';
import { colores, TRAZO_ICONO } from '../../theme';
import type { Votacion } from '../../types/dtos';

function Separador() {
  return <View className="h-3" />;
}

const clave = (v: Votacion) => String(v.id);

/** Todas las votaciones del viaje (abiertas primero) con sus resultados (RF-12). */
export function VotacionesScreen({ navigation, route }: PantallaViaje<'Votaciones'>) {
  const { viajeId } = route.params;
  const viaje = useViaje(viajeId);
  const votaciones = useVotaciones(viajeId);
  const [refrescando, setRefrescando] = useState(false);
  const soyOrganizador = viaje.data?.miRol === 'Organizador';

  const nueva = useCallback(() => navigation.navigate('FormularioVotacion', { viajeId }), [navigation, viajeId]);
  const ruleta = useCallback((opciones: string[]) => navigation.navigate('Ruleta', { opciones }), [navigation]);
  const renderItem = useCallback(
    ({ item }: { item: Votacion }) => <TarjetaVotacion v={item} soyOrganizador={soyOrganizador} onRuleta={ruleta} />,
    [soyOrganizador, ruleta],
  );

  const refrescar = async () => {
    setRefrescando(true);
    await votaciones.refetch();
    setRefrescando(false);
  };

  const vacio = votaciones.isPending ? (
    <View className="gap-3" accessibilityLabel="Cargando las votaciones">
      <Skeleton alto={160} redondeo={12} />
      <Skeleton alto={160} redondeo={12} />
    </View>
  ) : votaciones.isError ? (
    <EstadoVacio icono={WifiOff} titulo="No se pudieron cargar las votaciones" descripcion={votaciones.error.message} accion={{ titulo: 'Reintentar', onPress: () => votaciones.refetch() }} />
  ) : (
    <EstadoVacio
      icono={Vote}
      titulo="Aún no hay votaciones"
      descripcion={soyOrganizador ? 'Crea la primera para decidir entre todos.' : 'Cuando el organizador cree una, aparecerá aquí.'}
      accion={soyOrganizador ? { titulo: 'Nueva votación', onPress: nueva } : undefined}
    />
  );

  return (
    <Fondo>
      <Encabezado
        titulo="Votaciones"
        onAtras={() => navigation.goBack()}
        derecha={
          soyOrganizador ? (
            <BotonIcono onPress={nueva} etiqueta="Nueva votación">
              <Plus size={22} color={colores.texto} strokeWidth={TRAZO_ICONO} />
            </BotonIcono>
          ) : undefined
        }
      />
      <FlatList
        data={votaciones.data ?? []}
        keyExtractor={clave}
        renderItem={renderItem}
        ItemSeparatorComponent={Separador}
        ListEmptyComponent={vacio}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 48, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refrescando} onRefresh={refrescar} colors={[colores.acento]} tintColor={colores.acento} progressBackgroundColor={colores.superficie} />
        }
      />
    </Fondo>
  );
}
