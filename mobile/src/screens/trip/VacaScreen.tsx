import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { memo, useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, View } from 'react-native';

import { ProgresoVaca } from '../../components/trip/TarjetaViaje';
import { Avatar, BotonAnimado, BotonIcono, Encabezado, EstadoVacio, Fondo, Presionable, Skeleton, Texto } from '../../components/ui';
import { Check, ImagePlus, PiggyBank, Plus, Receipt, Trash2, WifiOff } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useConfirmarAportacion, useEliminarAportacion, useVaca } from '../../hooks/useGrupo';
import { useViaje } from '../../hooks/useViajes';
import type { PantallaViaje, TripStackParamList } from '../../navigation/tipos';
import { useAuthStore } from '../../store/authStore';
import { colores, TRAZO_ICONO } from '../../theme';
import type { Aportacion, VacaDetalle } from '../../types/dtos';
import { pesos } from '../../utils/formato';
import { fallaDePantalla } from '../../utils/errores';

const FilaAportacion = memo(function FilaAportacion({
  a,
  esMia,
  accesorios,
  puedeConfirmar,
  confirmando,
  onConfirmar,
  onComprobante,
  onEliminar,
}: {
  a: Aportacion;
  esMia: boolean;
  accesorios?: string[];
  puedeConfirmar: boolean;
  confirmando: boolean;
  onConfirmar: (a: Aportacion) => void;
  onComprobante: (a: Aportacion) => void;
  onEliminar: (a: Aportacion) => void;
}) {
  const confirmada = a.estado === 'Confirmada';
  return (
    <View className="gap-3 py-3.5">
      <View className="flex-row items-center gap-3">
        <Avatar animal={a.avatarAnimal} accesorios={accesorios} tamano={36} />
        <View className="min-w-0 flex-1">
          <Texto numberOfLines={1}>{esMia ? 'Tú' : a.usuarioNombre}</Texto>
          <Texto variante="secundario">{format(parseISO(a.fecha), "d MMM, HH:mm", { locale: es })}</Texto>
        </View>
        <View className="items-end">
          <Texto peso="semibold">{pesos(a.monto)}</Texto>
          <Texto variante="secundario" className={confirmada ? 'text-exito' : 'text-texto-3'}>
            {confirmada ? 'Confirmada' : 'Pendiente'}
          </Texto>
        </View>
      </View>
      <View className="flex-row items-center gap-4 pl-12">
        {a.comprobanteUrl ? (
          <Presionable onPress={() => onComprobante(a)} accessibilityRole="button" accessibilityLabel={`Ver comprobante de ${a.usuarioNombre}`} className="flex-row items-center gap-1.5">
            <Receipt size={16} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
            <Texto variante="secundario">Ver comprobante</Texto>
          </Presionable>
        ) : null}
        {esMia && !confirmada ? (
          <Presionable onPress={() => onEliminar(a)} accessibilityRole="button" accessibilityLabel={`Eliminar mi aportación de ${pesos(a.monto)}`} className="flex-row items-center gap-1.5">
            <Trash2 size={16} color={colores.peligro} strokeWidth={TRAZO_ICONO} />
            <Texto variante="secundario" className="text-peligro">
              Eliminar
            </Texto>
          </Presionable>
        ) : null}
        {puedeConfirmar && !confirmada ? (
          <BotonAnimado titulo="Confirmar" icono={Check} variante="secundario" compacto cargando={confirmando} onPress={() => onConfirmar(a)} />
        ) : null}
      </View>
    </View>
  );
});

function Separador() {
  return <View className="h-px bg-borde" />;
}

function Resumen({ v }: { v: VacaDetalle }) {
  return (
    <View className="gap-4 pb-4">
      <View className="gap-4 rounded-xl border border-borde bg-superficie p-4">
        <ProgresoVaca vaca={v} />
        <View className="flex-row">
          <View className="flex-1">
            <Texto variante="etiqueta">Confirmado</Texto>
            <Texto variante="titulo" className="mt-1" numberOfLines={1} adjustsFontSizeToFit>
              {pesos(v.totalConfirmado)}
            </Texto>
          </View>
          <View className="flex-1">
            <Texto variante="etiqueta">Por confirmar</Texto>
            <Texto variante="titulo" className="mt-1 text-texto-2" numberOfLines={1} adjustsFontSizeToFit>
              {pesos(v.totalPendiente)}
            </Texto>
          </View>
        </View>
        {v.metaPorPersona !== null ? <Texto variante="secundario">Meta por persona: {pesos(v.metaPorPersona)}</Texto> : null}
      </View>
      <Texto variante="etiqueta">Aportaciones</Texto>
    </View>
  );
}

const clave = (a: Aportacion) => String(a.id);

/**
 * La vaca (RF-11): progreso "integrantes que ya aportaron ÷ total", montos confirmados y por
 * confirmar, y las aportaciones con su comprobante. El organizador confirma las pendientes.
 */
/**
 * Contenido de la vaca. `incrustado` = dentro de la pestaña Gastos del detalle del viaje: la lista no
 * hace scroll propio (lo hace la pantalla del viaje) y no lleva "jalar para actualizar".
 */
export function ContenidoVaca({ viajeId, incrustado = false }: { viajeId: number; incrustado?: boolean }) {
  const navigation = useNavigation<NativeStackNavigationProp<TripStackParamList>>();
  const usuario = useAuthStore((s) => s.usuario);
  const viaje = useViaje(viajeId);
  const vaca = useVaca(viajeId);
  const confirmar = useConfirmarAportacion(viajeId);
  const eliminar = useEliminarAportacion(viajeId);
  const [refrescando, setRefrescando] = useState(false);
  const soyOrganizador = viaje.data?.miRol === 'Organizador';
  const miId = usuario?.id ?? 0;

  const registrar = useCallback(() => navigation.navigate('FormularioAportacion', { viajeId }), [navigation, viajeId]);
  const verComprobante = useCallback(
    (a: Aportacion) => navigation.navigate('Comprobante', { ruta: a.comprobanteUrl!, titulo: `${a.usuarioNombre.split(' ')[0]} · ${pesos(a.monto)}` }),
    [navigation],
  );
  const pedirConfirmacion = useCallback(
    (a: Aportacion) => {
      haptica.aviso();
      Alert.alert('Confirmar aportación', `¿Ya recibiste ${pesos(a.monto)} de ${a.usuarioNombre}? Revisa antes el comprobante.`, [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: () =>
            confirmar.mutate(a.id, {
              onSuccess: () => haptica.exito(),
              onError: (e) => Alert.alert('No se pudo confirmar', e.message),
            }),
        },
      ]);
    },
    [confirmar],
  );

  const pedirEliminar = useCallback(
    (a: Aportacion) => {
      haptica.aviso();
      Alert.alert('Eliminar aportación', `Se borrará tu aportación de ${pesos(a.monto)} y su comprobante.`, [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () =>
            eliminar.mutate(a.id, {
              onSuccess: () => haptica.exito(),
              onError: (e) => Alert.alert('No se pudo eliminar', e.message),
            }),
        },
      ]);
    },
    [eliminar],
  );

  const renderItem = useCallback(
    ({ item }: { item: Aportacion }) => (
      <FilaAportacion
        a={item}
        esMia={item.usuarioId === miId}
        accesorios={viaje.data?.miembros.find((m) => m.usuarioId === item.usuarioId)?.avatarAccesorios}
        puedeConfirmar={soyOrganizador}
        confirmando={confirmar.isPending && confirmar.variables === item.id}
        onConfirmar={pedirConfirmacion}
        onComprobante={verComprobante}
        onEliminar={pedirEliminar}
      />
    ),
    [miId, viaje.data, soyOrganizador, confirmar.isPending, confirmar.variables, pedirConfirmacion, verComprobante, pedirEliminar],
  );

  const refrescar = async () => {
    setRefrescando(true);
    await vaca.refetch();
    setRefrescando(false);
  };

  let cuerpo;
  if (vaca.isPending) {
    cuerpo = (
      <View className={`gap-4 ${incrustado ? '' : 'px-5 pt-2'}`} accessibilityLabel="Cargando la vaca">
        <Skeleton alto={150} redondeo={12} />
        <Skeleton alto={60} />
        <Skeleton alto={60} />
      </View>
    );
  } else if (fallaDePantalla(vaca)) {
    cuerpo = (
      <View className={incrustado ? '' : 'flex-1 justify-center px-5'}>
        <EstadoVacio icono={WifiOff} titulo="No se pudo cargar la vaca" descripcion={vaca.error.message} accion={{ titulo: 'Reintentar', onPress: () => vaca.refetch() }} />
      </View>
    );
  } else {
    cuerpo = (
      <FlatList
        data={vaca.data.aportaciones}
        keyExtractor={clave}
        renderItem={renderItem}
        ItemSeparatorComponent={Separador}
        ListHeaderComponent={<Resumen v={vaca.data} />}
        ListEmptyComponent={<EstadoVacio icono={PiggyBank} titulo="Nadie ha aportado todavía" descripcion="Registra tu aportación con la foto del comprobante." />}
        ListFooterComponent={<BotonAnimado titulo="Registrar mi aportación" icono={ImagePlus} onPress={registrar} className="mt-6" />}
        contentContainerStyle={incrustado ? undefined : { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 48 }}
        scrollEnabled={!incrustado}
        showsVerticalScrollIndicator={false}
        refreshControl={
          incrustado ? undefined : (
            <RefreshControl refreshing={refrescando} onRefresh={refrescar} colors={[colores.acento]} tintColor={colores.acento} progressBackgroundColor={colores.superficie} />
          )
        }
      />
    );
  }

  return cuerpo;
}

export function VacaScreen({ navigation, route }: PantallaViaje<'Vaca'>) {
  const { viajeId } = route.params;
  const registrar = () => navigation.navigate('FormularioAportacion', { viajeId });
  return (
    <Fondo>
      <Encabezado
        titulo="Vaca"
        onAtras={() => navigation.goBack()}
        derecha={
          <BotonIcono onPress={registrar} etiqueta="Registrar mi aportación">
            <Plus size={22} color={colores.texto} strokeWidth={TRAZO_ICONO} />
          </BotonIcono>
        }
      />
      <ContenidoVaca viajeId={viajeId} />
    </Fondo>
  );
}
