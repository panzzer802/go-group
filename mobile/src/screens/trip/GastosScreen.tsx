import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { memo, useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, View } from 'react-native';

import { iconoCategoria } from '../../components/trip/categorias';
import { BotonIcono, Encabezado, EstadoVacio, Fondo, Presionable, Skeleton, Texto } from '../../components/ui';
import { Plus, Receipt, Trash2, WifiOff } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useEliminarGasto, useGastos } from '../../hooks/useGastos';
import { useViaje } from '../../hooks/useViajes';
import type { PantallaViaje } from '../../navigation/tipos';
import { useAuthStore } from '../../store/authStore';
import { colores, TRAZO_ICONO } from '../../theme';
import type { Gasto } from '../../types/dtos';
import { pesos } from '../../utils/formato';

const FilaGasto = memo(function FilaGasto({
  gasto,
  miId,
  grupal,
  puedeModificar,
  onAbrir,
  onEliminar,
}: {
  gasto: Gasto;
  miId: number;
  grupal: boolean;
  puedeModificar: boolean;
  onAbrir: (g: Gasto) => void;
  onEliminar: (g: Gasto) => void;
}) {
  const Icono = iconoCategoria[gasto.categoria];
  const pago = gasto.pagadoPorId === miId ? 'Pagaste tú' : `Pagó ${gasto.pagadoPorNombre.split(' ')[0]}`;
  const entre = gasto.participantes.length === 1 ? 'solo 1' : `entre ${gasto.participantes.length}`;
  const dia = format(parseISO(gasto.fecha), 'd MMM', { locale: es });
  // En un viaje individual no hay "quién pagó" ni "entre cuántos" (RF-17).
  const detalle = grupal ? `${pago} · ${entre} · ${dia}` : dia;
  return (
    <Presionable
      onPress={() => onAbrir(gasto)}
      disabled={!puedeModificar}
      accessibilityRole="button"
      accessibilityLabel={`${gasto.concepto}, ${pesos(gasto.monto)}. ${detalle}.${puedeModificar ? ' Toca para editar.' : ''}`}
      className="flex-row items-center gap-3 py-3.5"
    >
      <View className="h-10 w-10 items-center justify-center rounded-full border border-borde bg-superficie">
        <Icono size={18} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
      </View>
      <View className="min-w-0 flex-1">
        <Texto peso="semibold" numberOfLines={1}>
          {gasto.concepto}
        </Texto>
        <Texto variante="secundario" numberOfLines={1}>
          {detalle}
        </Texto>
      </View>
      <Texto peso="semibold">{pesos(gasto.monto)}</Texto>
      {puedeModificar ? (
        <BotonIcono onPress={() => onEliminar(gasto)} etiqueta={`Eliminar ${gasto.concepto}`}>
          <Trash2 size={18} color={colores.peligro} strokeWidth={TRAZO_ICONO} />
        </BotonIcono>
      ) : null}
    </Presionable>
  );
});

function Separador() {
  return <View className="h-px bg-borde" />;
}

const clave = (g: Gasto) => String(g.id);

/** Lista de gastos del viaje (RF-09). Tocar un gasto propio (o cualquiera, si eres organizador) lo abre para editar. */
export function GastosScreen({ navigation, route }: PantallaViaje<'Gastos'>) {
  const { viajeId } = route.params;
  const usuario = useAuthStore((s) => s.usuario);
  const viaje = useViaje(viajeId);
  const gastos = useGastos(viajeId);
  const eliminar = useEliminarGasto(viajeId);
  const [refrescando, setRefrescando] = useState(false);
  const miId = usuario?.id ?? 0;
  const soyOrganizador = viaje.data?.miRol === 'Organizador';
  const grupal = viaje.data?.tipo === 'Grupal';

  const nuevo = useCallback(() => navigation.navigate('FormularioGasto', { viajeId }), [navigation, viajeId]);
  const abrir = useCallback((g: Gasto) => navigation.navigate('FormularioGasto', { viajeId, gastoId: g.id }), [navigation, viajeId]);
  const confirmarEliminar = useCallback(
    (g: Gasto) => {
      haptica.aviso();
      Alert.alert('Eliminar gasto', `Se borrará "${g.concepto}" (${pesos(g.monto)}) y el balance se recalculará.`, [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () =>
            eliminar.mutate(g.id, {
              onSuccess: () => haptica.exito(),
              onError: (e) => Alert.alert('No se pudo eliminar', e.message),
            }),
        },
      ]);
    },
    [eliminar],
  );

  const refrescar = async () => {
    setRefrescando(true);
    await gastos.refetch();
    setRefrescando(false);
  };

  const renderItem = useCallback(
    ({ item }: { item: Gasto }) => (
      <FilaGasto
        gasto={item}
        miId={miId}
        grupal={grupal}
        puedeModificar={soyOrganizador || item.pagadoPorId === miId}
        onAbrir={abrir}
        onEliminar={confirmarEliminar}
      />
    ),
    [miId, grupal, soyOrganizador, abrir, confirmarEliminar],
  );

  const total = (gastos.data ?? []).reduce((s, g) => s + g.monto, 0);

  const vacio = gastos.isPending ? (
    <View className="gap-3 pt-2" accessibilityLabel="Cargando los gastos">
      <Skeleton alto={56} redondeo={12} />
      <Skeleton alto={56} redondeo={12} />
      <Skeleton alto={56} redondeo={12} />
    </View>
  ) : gastos.isError ? (
    <EstadoVacio icono={WifiOff} titulo="No se pudieron cargar los gastos" descripcion={gastos.error.message} accion={{ titulo: 'Reintentar', onPress: () => gastos.refetch() }} />
  ) : (
    <EstadoVacio icono={Receipt} titulo="Aún no hay gastos" descripcion="Registra el primero y GO-GROUP calcula quién le debe a quién." accion={{ titulo: 'Agregar gasto', onPress: nuevo }} />
  );

  return (
    <Fondo>
      <Encabezado
        titulo="Gastos"
        onAtras={() => navigation.goBack()}
        derecha={
          <BotonIcono onPress={nuevo} etiqueta="Agregar gasto">
            <Plus size={22} color={colores.texto} strokeWidth={TRAZO_ICONO} />
          </BotonIcono>
        }
      />
      <FlatList
        data={gastos.data ?? []}
        keyExtractor={clave}
        renderItem={renderItem}
        ItemSeparatorComponent={Separador}
        ListEmptyComponent={vacio}
        ListHeaderComponent={
          gastos.data?.length ? (
            <View className="flex-row items-baseline justify-between pb-2 pt-1">
              <Texto variante="etiqueta">{gastos.data.length === 1 ? '1 gasto' : `${gastos.data.length} gastos`}</Texto>
              <Texto variante="secundario">Total {pesos(total)}</Texto>
            </View>
          ) : undefined
        }
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        initialNumToRender={12}
        windowSize={7}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={refrescar}
            colors={[colores.acento]}
            tintColor={colores.acento}
            progressBackgroundColor={colores.superficie}
          />
        }
      />
    </Fondo>
  );
}
