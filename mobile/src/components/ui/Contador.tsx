import { View } from 'react-native';

import { haptica } from '../../hooks/haptica';
import { colores, TRAZO_ICONO } from '../../theme';
import { BotonIcono } from './BotonIcono';
import { Minus, Plus, type LucideIcon } from './iconos';
import { Texto } from './Texto';

interface Props {
  etiqueta: string;
  valor: number;
  onCambiar: (n: number) => void;
  minimo?: number;
  maximo?: number;
  icono?: LucideIcon;
  /** Texto bajo la etiqueta (p. ej. "De 2 a 8"). */
  ayuda?: string;
}

/** Contador con botones − y + (p. ej. número de personas). */
export function Contador({ etiqueta, valor, onCambiar, minimo = 1, maximo = 8, icono: Icono, ayuda }: Props) {
  const cambiar = (n: number) => {
    if (n < minimo || n > maximo) return;
    haptica.seleccion();
    onCambiar(n);
  };
  return (
    <View className="flex-row items-center gap-3 rounded-xl border border-borde bg-superficie px-3.5 py-2" accessibilityRole="adjustable" accessibilityLabel={`${etiqueta}: ${valor}`}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => cambiar(valor + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
    >
      {Icono ? <Icono size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} /> : null}
      <View className="flex-1">
        <Texto>{etiqueta}</Texto>
        {ayuda ? <Texto variante="secundario">{ayuda}</Texto> : null}
      </View>
      <BotonIcono onPress={() => cambiar(valor - 1)} etiqueta="Menos" deshabilitado={valor <= minimo}>
        <Minus size={20} color={valor <= minimo ? colores.texto3 : colores.acento} strokeWidth={TRAZO_ICONO} />
      </BotonIcono>
      <Texto peso="semibold" className="w-8 text-center" style={{ fontSize: 18 }}>
        {valor}
      </Texto>
      <BotonIcono onPress={() => cambiar(valor + 1)} etiqueta="Más" deshabilitado={valor >= maximo}>
        <Plus size={20} color={valor >= maximo ? colores.texto3 : colores.acento} strokeWidth={TRAZO_ICONO} />
      </BotonIcono>
    </View>
  );
}
