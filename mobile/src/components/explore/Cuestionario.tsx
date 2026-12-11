import { useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { haptica } from '../../hooks/haptica';
import type { DuracionPreferida, Preferencias } from '../../store/preferenciasStore';
import type { CategoriaDestino, ClimaViaje } from '../../types/dtos';
import { BotonAnimado, HojaInferior, Presionable, Texto } from '../ui';

interface Opcion<T> {
  etiqueta: string;
  valor: T;
}

const PERSONAS: Opcion<number | null>[] = [
  { etiqueta: 'Solo yo', valor: 1 },
  { etiqueta: '2', valor: 2 },
  { etiqueta: '3 o 4', valor: 4 },
  { etiqueta: '5 a 8', valor: 6 },
  { etiqueta: 'Me da igual', valor: null },
];
const CLIMAS: Opcion<ClimaViaje | null>[] = [
  { etiqueta: 'Calor', valor: 'Calor' },
  { etiqueta: 'Templado', valor: 'Templado' },
  { etiqueta: 'Frío', valor: 'Frio' },
  { etiqueta: 'Me da igual', valor: null },
];
const DURACIONES: Opcion<DuracionPreferida | null>[] = [
  { etiqueta: 'Exprés (1 o 2 días)', valor: 'express' },
  { etiqueta: 'Fin de semana', valor: 'finde' },
  { etiqueta: 'Largo (4 días o más)', valor: 'largo' },
  { etiqueta: 'Me da igual', valor: null },
];
const PRESUPUESTOS: Opcion<number | null>[] = [
  { etiqueta: 'Hasta $3,000', valor: 3000 },
  { etiqueta: 'Hasta $6,000', valor: 6000 },
  { etiqueta: 'Hasta $10,000', valor: 10000 },
  { etiqueta: 'Sin límite', valor: null },
];
export const INTERESES: Opcion<CategoriaDestino>[] = [
  { etiqueta: 'Playa', valor: 'Playa' },
  { etiqueta: 'Ciudad', valor: 'Ciudad' },
  { etiqueta: 'Montaña', valor: 'Montana' },
  { etiqueta: 'Pueblo mágico', valor: 'PuebloMagico' },
  { etiqueta: 'Desierto', valor: 'Desierto' },
];

function Chips<T>({ titulo, opciones, activo, onElegir, multiple = false }: { titulo: string; opciones: Opcion<T>[]; activo: (v: T) => boolean; onElegir: (v: T) => void; multiple?: boolean }) {
  return (
    <View className="mb-5 gap-2">
      <Texto variante="etiqueta">{titulo}</Texto>
      <View className="flex-row flex-wrap gap-2">
        {opciones.map((o) => {
          const si = activo(o.valor);
          return (
            <Presionable
              key={o.etiqueta}
              onPress={() => {
                haptica.seleccion();
                onElegir(o.valor);
              }}
              accessibilityRole={multiple ? 'checkbox' : 'radio'}
              accessibilityState={multiple ? { checked: si } : { selected: si }}
              accessibilityLabel={`${titulo}: ${o.etiqueta}`}
              className={`rounded-full border px-3.5 py-1.5 ${si ? 'border-acento bg-acento/10' : 'border-borde'}`}
            >
              <Texto variante="secundario" className={si ? 'text-acento' : 'text-texto'}>
                {o.etiqueta}
              </Texto>
            </Presionable>
          );
        })}
      </View>
    </View>
  );
}

interface Props {
  visible: boolean;
  inicial: Preferencias;
  onListo: (p: Preferencias) => void;
  onSaltar: () => void;
}

/** Mini cuestionario de Explorar en una hoja: todas las preguntas son opcionales y se puede saltar. */
export function Cuestionario({ visible, inicial, onListo, onSaltar }: Props) {
  const [p, setP] = useState<Preferencias>(inicial);
  const cambiar = <K extends keyof Preferencias>(k: K, v: Preferencias[K]) => setP((x) => ({ ...x, [k]: v }));

  return (
    <Modal visible={visible} transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={onSaltar}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <HojaInferior onCerrada={onSaltar}>
          {(cerrar) => (
            <>
              <Texto variante="titulo">¿Cómo es tu viaje ideal?</Texto>
              <Texto variante="secundario" className="mb-4 mt-1">
                Contesta lo que quieras y ordenamos las recomendaciones para ti.
              </Texto>
              <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} showsVerticalScrollIndicator={false}>
                <Chips titulo="¿Cuántas personas?" opciones={PERSONAS} activo={(v) => v === p.personas} onElegir={(v) => cambiar('personas', v)} />
                <Chips titulo="Clima" opciones={CLIMAS} activo={(v) => v === p.clima} onElegir={(v) => cambiar('clima', v)} />
                <Chips titulo="Tipo de viaje" opciones={DURACIONES} activo={(v) => v === p.duracion} onElegir={(v) => cambiar('duracion', v)} />
                <Chips titulo="Presupuesto por persona" opciones={PRESUPUESTOS} activo={(v) => v === p.presupuesto} onElegir={(v) => cambiar('presupuesto', v)} />
                <Chips
                  titulo="Intereses"
                  multiple
                  opciones={INTERESES}
                  activo={(v) => p.intereses.includes(v)}
                  onElegir={(v) => cambiar('intereses', p.intereses.includes(v) ? p.intereses.filter((x) => x !== v) : [...p.intereses, v])}
                />
              </ScrollView>
              <View className="mt-2 flex-row gap-3">
                <View className="flex-1">
                  <BotonAnimado titulo="Saltar" variante="secundario" onPress={cerrar} />
                </View>
                <View className="flex-[2]">
                  <BotonAnimado
                    titulo="Ver recomendaciones"
                    onPress={() => {
                      haptica.exito();
                      onListo(p);
                    }}
                  />
                </View>
              </View>
            </>
          )}
        </HojaInferior>
      </GestureHandlerRootView>
    </Modal>
  );
}
