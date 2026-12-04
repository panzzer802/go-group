import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { memo, useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, View } from 'react-native';

import { Avatar, BotonAnimado, Encabezado, EstadoVacio, Fondo, Skeleton, Texto } from '../../components/ui';
import { ArrowRight, CircleCheck, Receipt, WifiOff } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useBalance, useRegistrarPago } from '../../hooks/useGastos';
import { useViaje } from '../../hooks/useViajes';
import type { PantallaViaje } from '../../navigation/tipos';
import { useAuthStore } from '../../store/authStore';
import { colores, TRAZO_ICONO } from '../../theme';
import type { Balance, Saldo, Transferencia } from '../../types/dtos';
import { pesos } from '../../utils/formato';
import { fallaDePantalla } from '../../utils/errores';

const primerNombre = (nombre: string) => nombre.split(' ')[0];

/** Texto y color del saldo: positivo = le deben; negativo = debe. */
function describirSaldo(saldo: number): { texto: string; clase: string } {
  if (saldo > 0) return { texto: `le deben ${pesos(saldo)}`, clase: 'text-exito' };
  if (saldo < 0) return { texto: `debe ${pesos(-saldo)}`, clase: 'text-peligro' };
  return { texto: 'a mano', clase: 'text-texto-3' };
}

function FilaSaldo({ saldo, esYo, accesorios }: { saldo: Saldo; esYo: boolean; accesorios?: string[] }) {
  const { texto, clase } = describirSaldo(saldo.saldo);
  return (
    <View className="flex-row items-center gap-3 py-2.5">
      <Avatar animal={saldo.avatarAnimal} fotoUrl={saldo.fotoUrl} accesorios={accesorios} tamano={32} />
      <View className="min-w-0 flex-1">
        <Texto numberOfLines={1}>
          {esYo ? 'Tú' : saldo.nombre}
          {!saldo.esIntegrante ? <Texto className="text-texto-3"> (salió)</Texto> : null}
        </Texto>
        <Texto variante="secundario" numberOfLines={1}>
          Pagó {pesos(saldo.pagado)} · le tocó {pesos(saldo.corresponde)}
        </Texto>
      </View>
      <Texto variante="secundario" peso="semibold" className={clase}>
        {texto}
      </Texto>
    </View>
  );
}

const FilaTransferencia = memo(function FilaTransferencia({
  t,
  miId,
  puedeMarcar,
  ocupado,
  bloqueado,
  onMarcar,
}: {
  t: Transferencia;
  miId: number;
  puedeMarcar: boolean;
  ocupado: boolean;
  /** Hay otro pago enviándose: no se puede marcar ninguno hasta que termine. */
  bloqueado: boolean;
  onMarcar: (t: Transferencia) => void;
}) {
  const de = t.deUsuarioId === miId ? 'Tú' : primerNombre(t.deNombre);
  const a = t.aUsuarioId === miId ? 'ti' : primerNombre(t.aNombre);
  return (
    <View className="gap-3 rounded-xl border border-borde bg-superficie p-4" accessibilityLabel={`${de} le paga ${pesos(t.monto)} a ${a}`}>
      <View className="flex-row items-center gap-2">
        <Texto peso="semibold" numberOfLines={1} className="shrink">
          {de}
        </Texto>
        <ArrowRight size={16} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
        <Texto peso="semibold" numberOfLines={1} className="flex-1">
          {t.aUsuarioId === miId ? 'Tú' : primerNombre(t.aNombre)}
        </Texto>
        <Texto peso="semibold" className="text-acento">
          {pesos(t.monto)}
        </Texto>
      </View>
      {puedeMarcar ? (
        <BotonAnimado titulo="Marcar como pagado" icono={CircleCheck} variante="secundario" compacto cargando={ocupado} deshabilitado={bloqueado} onPress={() => onMarcar(t)} />
      ) : null}
    </View>
  );
});

function Separador() {
  return <View className="h-3" />;
}

/** Encabezado de la lista: totales y saldo de cada integrante. */
function Resumen({ balance, miId, accesoriosDe }: { balance: Balance; miId: number; accesoriosDe: (id: number) => string[] | undefined }) {
  return (
    <View className="gap-6 pb-4">
      <View className="flex-row rounded-xl border border-borde bg-superficie">
        <View className="flex-1 border-r border-borde p-4">
          <Texto variante="etiqueta">Total gastado</Texto>
          <Texto variante="titulo" className="mt-1" numberOfLines={1} adjustsFontSizeToFit>
            {pesos(balance.totalGastado)}
          </Texto>
        </View>
        <View className="flex-1 p-4">
          <Texto variante="etiqueta">Por persona</Texto>
          <Texto variante="titulo" className="mt-1" numberOfLines={1} adjustsFontSizeToFit>
            {pesos(balance.promedioPorPersona)}
          </Texto>
        </View>
      </View>

      <View>
        <Texto variante="etiqueta" className="mb-1">
          Saldos
        </Texto>
        {balance.saldos.map((s) => (
          <FilaSaldo key={s.usuarioId} saldo={s} esYo={s.usuarioId === miId} accesorios={accesoriosDe(s.usuarioId)} />
        ))}
      </View>

      <Texto variante="etiqueta">Para quedar a mano</Texto>
    </View>
  );
}

/** Pagos ya registrados (historial). */
function Pagos({ balance, miId }: { balance: Balance; miId: number }) {
  if (balance.pagos.length === 0) return null;
  return (
    <View className="mt-8">
      <Texto variante="etiqueta" className="mb-1">
        Pagos registrados
      </Texto>
      {balance.pagos.map((p) => (
        <View key={p.id} className="flex-row items-center gap-2 border-b border-borde py-3">
          <Texto variante="secundario" className="flex-1" numberOfLines={1}>
            {p.deUsuarioId === miId ? 'Tú' : primerNombre(p.deNombre)} le pagó a {p.aUsuarioId === miId ? 'ti' : primerNombre(p.aNombre)} ·{' '}
            {format(parseISO(p.fecha), 'd MMM', { locale: es })}
          </Texto>
          <Texto variante="secundario" peso="semibold">
            {pesos(p.monto)}
          </Texto>
        </View>
      ))}
    </View>
  );
}

const clave = (t: Transferencia) => `${t.deUsuarioId}-${t.aUsuarioId}`;

/**
 * Cuentas del viaje (CU-03): total gastado, saldo de cada quien y las transferencias mínimas.
 * Quien paga, quien recibe o el organizador pueden marcar una transferencia como pagada.
 */
export function BalanceScreen({ navigation, route }: PantallaViaje<'Balance'>) {
  const { viajeId } = route.params;
  const usuario = useAuthStore((s) => s.usuario);
  const viaje = useViaje(viajeId);
  const balance = useBalance(viajeId);
  const pagar = useRegistrarPago(viajeId);
  const [refrescando, setRefrescando] = useState(false);
  const [marcando, setMarcando] = useState<string | null>(null);
  const miId = usuario?.id ?? 0;
  const soyOrganizador = viaje.data?.miRol === 'Organizador';

  const marcar = useCallback(
    (t: Transferencia) => {
      haptica.aviso();
      const de = t.deUsuarioId === miId ? 'Tú' : primerNombre(t.deNombre);
      const a = t.aUsuarioId === miId ? 'ti' : primerNombre(t.aNombre);
      Alert.alert('Marcar como pagado', `${de} le pagó ${pesos(t.monto)} a ${a}. El balance se recalculará.`, [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: () => {
            setMarcando(clave(t));
            pagar.mutate(
              { deUsuarioId: t.deUsuarioId, aUsuarioId: t.aUsuarioId, monto: t.monto },
              {
                onSuccess: () => haptica.exito(),
                onError: (e) => {
                  haptica.error();
                  Alert.alert('No se pudo registrar el pago', e.message);
                },
                onSettled: () => setMarcando(null),
              },
            );
          },
        },
      ]);
    },
    [miId, pagar],
  );

  const renderItem = useCallback(
    ({ item }: { item: Transferencia }) => (
      <FilaTransferencia
        t={item}
        miId={miId}
        puedeMarcar={soyOrganizador || item.deUsuarioId === miId || item.aUsuarioId === miId}
        ocupado={marcando === clave(item)}
        bloqueado={marcando !== null && marcando !== clave(item)}
        onMarcar={marcar}
      />
    ),
    [miId, soyOrganizador, marcando, marcar],
  );

  const refrescar = async () => {
    setRefrescando(true);
    await balance.refetch();
    setRefrescando(false);
  };

  const b = balance.data;

  let contenido;
  if (balance.isPending) {
    contenido = (
      <View className="gap-4 px-5 pt-2" accessibilityLabel="Cargando el balance">
        <Skeleton alto={84} redondeo={12} />
        <Skeleton alto={40} />
        <Skeleton alto={40} />
        <Skeleton alto={96} redondeo={12} />
      </View>
    );
  } else if (fallaDePantalla(balance)) {
    contenido = (
      <View className="flex-1 justify-center px-5">
        <EstadoVacio icono={WifiOff} titulo="No se pudo calcular el balance" descripcion={balance.error.message} accion={{ titulo: 'Reintentar', onPress: () => balance.refetch() }} />
      </View>
    );
  } else if (b && b.totalGastos === 0) {
    contenido = (
      <View className="flex-1 justify-center px-5">
        <EstadoVacio
          icono={Receipt}
          titulo="Sin gastos todavía"
          descripcion="Cuando registren gastos, aquí verán quién le debe a quién."
          accion={{ titulo: 'Agregar gasto', onPress: () => navigation.navigate('FormularioGasto', { viajeId }) }}
        />
      </View>
    );
  } else if (b) {
    contenido = (
      <FlatList
        data={b.transferencias}
        keyExtractor={clave}
        renderItem={renderItem}
        ItemSeparatorComponent={Separador}
        ListHeaderComponent={<Resumen balance={b} miId={miId} accesoriosDe={(id) => viaje.data?.miembros.find((m) => m.usuarioId === id)?.avatarAccesorios} />}
        ListEmptyComponent={
          <View className="items-center gap-2 rounded-xl border border-borde bg-superficie p-6">
            <CircleCheck size={28} color={colores.exito} strokeWidth={TRAZO_ICONO} />
            <Texto variante="subtitulo">Están a mano</Texto>
            <Texto variante="secundario" className="text-center">
              Nadie le debe nada a nadie.
            </Texto>
          </View>
        }
        ListFooterComponent={<Pagos balance={b} miId={miId} />}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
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
    );
  }

  return (
    <Fondo>
      <Encabezado titulo="Cuentas del viaje" onAtras={() => navigation.goBack()} />
      {contenido}
    </Fondo>
  );
}
