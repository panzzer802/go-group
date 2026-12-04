import { useNavigation } from '@react-navigation/native';
import { View } from 'react-native';

import { useBalance } from '../../hooks/useGastos';
import { colores, TRAZO_ICONO } from '../../theme';
import type { ViajeDetalle } from '../../types/dtos';
import { pesos } from '../../utils/formato';
import { fallaDePantalla } from '../../utils/errores';
import { BotonAnimado, EstadoVacio, Presionable, Skeleton, Texto } from '../ui';
import { ChevronRight, HandCoins, PiggyBank, Plus, Receipt, Scale, WifiOff, type LucideIcon } from '../ui/iconos';

function FilaEnlace({ icono: Icono, titulo, detalle, onPress, ultima = false }: { icono: LucideIcon; titulo: string; detalle: string; onPress: () => void; ultima?: boolean }) {
  return (
    <Presionable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${titulo}, ${detalle}`} className={`flex-row items-center gap-3 py-3.5 ${ultima ? '' : 'border-b border-borde'}`}>
      <Icono size={18} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
      <Texto className="flex-1">{titulo}</Texto>
      <Texto variante="secundario">{detalle}</Texto>
      <ChevronRight size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
    </Presionable>
  );
}

/** Mi saldo en palabras: "Te deben $350", "Debes $350" o "Estás a mano". */
function textoMiSaldo(saldo: number): { texto: string; clase: string } {
  if (saldo > 0) return { texto: `Te deben ${pesos(saldo)}`, clase: 'text-exito' };
  if (saldo < 0) return { texto: `Debes ${pesos(-saldo)}`, clase: 'text-peligro' };
  return { texto: 'Estás a mano', clase: 'text-texto' };
}

/**
 * Pestaña Gastos del detalle (RF-09 y RF-10): resumen del balance y accesos a la lista de
 * gastos y a las cuentas del viaje. Las listas largas viven en sus propias pantallas con
 * FlatList (aquí no se anida una lista virtualizada dentro del ScrollView del detalle).
 */
export function PestanaGastos({ viaje, miId }: { viaje: ViajeDetalle; miId: number }) {
  const navigation = useNavigation();
  const balance = useBalance(viaje.id);
  const grupal = viaje.tipo === 'Grupal';
  const ir = (screen: 'Gastos' | 'Balance' | 'FormularioGasto' | 'Vaca') =>
    navigation.navigate('Viaje', { screen, params: { viajeId: viaje.id } });

  if (balance.isPending) {
    return (
      <View className="gap-3" accessibilityLabel="Cargando los gastos">
        <Skeleton alto={96} redondeo={12} />
        <Skeleton alto={48} />
      </View>
    );
  }
  if (fallaDePantalla(balance)) {
    return <EstadoVacio icono={WifiOff} titulo="No se pudieron cargar los gastos" descripcion={balance.error.message} accion={{ titulo: 'Reintentar', onPress: () => balance.refetch() }} />;
  }

  const b = balance.data;
  if (b.totalGastos === 0) {
    return (
      <EstadoVacio
        icono={Receipt}
        titulo="Aún no hay gastos"
        descripcion={grupal ? 'Registra un gasto y elige entre quiénes se divide.' : 'Lleva la cuenta de lo que gastas en tu viaje.'}
        accion={{ titulo: 'Agregar gasto', onPress: () => ir('FormularioGasto') }}
      />
    );
  }

  const miSaldo = b.saldos.find((s) => s.usuarioId === miId)?.saldo ?? 0;
  const { texto, clase } = textoMiSaldo(miSaldo);
  const pendientes = b.transferencias.length;

  return (
    <View className="gap-4">
      <View className="rounded-xl border border-borde bg-superficie p-4">
        <Texto variante="etiqueta">Total gastado</Texto>
        <Texto variante="display" className="mt-1" numberOfLines={1} adjustsFontSizeToFit>
          {pesos(b.totalGastado)}
        </Texto>
        {grupal ? (
          <Texto peso="semibold" className={`mt-2 ${clase}`}>
            {texto}
          </Texto>
        ) : null}
      </View>

      <View className="rounded-xl border border-borde bg-superficie px-4">
        <FilaEnlace icono={HandCoins} titulo="Gastos" detalle={String(b.totalGastos)} onPress={() => ir('Gastos')} ultima={!grupal} />
        {grupal ? (
          <FilaEnlace
            icono={Scale}
            titulo="Cuentas del viaje"
            detalle={pendientes === 0 ? 'A mano' : pendientes === 1 ? '1 pago' : `${pendientes} pagos`}
            onPress={() => ir('Balance')}
            ultima={!viaje.vaca}
          />
        ) : null}
        {viaje.vaca ? (
          <FilaEnlace icono={PiggyBank} titulo="Vaca" detalle={`${viaje.vaca.aportaron} de ${viaje.vaca.total}`} onPress={() => ir('Vaca')} ultima />
        ) : null}
      </View>

      <BotonAnimado titulo="Agregar gasto" icono={Plus} onPress={() => ir('FormularioGasto')} />
    </View>
  );
}
