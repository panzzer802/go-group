import { memo, useCallback, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, View } from 'react-native';

import { EstadoVacio, Fondo, Presionable, SkeletonTarjetaViaje, Texto } from '../../components/ui';
import { CalendarDays, ChevronRight, Compass, MapPin, Users, WifiOff } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useCatalogo } from '../../hooks/useCatalogo';
import type { PantallaTab } from '../../navigation/tipos';
import { colores, TRAZO_ICONO } from '../../theme';
import type { FiltrosCatalogo, PlantillaResumen } from '../../types/dtos';
import { pesos } from '../../utils/formato';

interface Opcion<T> {
  etiqueta: string;
  valor: T;
}

const PERSONAS: Opcion<number | undefined>[] = [
  { etiqueta: 'Todas', valor: undefined },
  { etiqueta: 'Solo yo', valor: 1 },
  { etiqueta: '2', valor: 2 },
  { etiqueta: '4', valor: 4 },
  { etiqueta: '6', valor: 6 },
  { etiqueta: '8', valor: 8 },
];

const DURACIONES: Opcion<Pick<FiltrosCatalogo, 'diasMin' | 'diasMax'>>[] = [
  { etiqueta: 'Cualquiera', valor: {} },
  { etiqueta: '1 a 3 días', valor: { diasMax: 3 } },
  { etiqueta: '4 o 5 días', valor: { diasMin: 4, diasMax: 5 } },
  { etiqueta: '6 días o más', valor: { diasMin: 6 } },
];

/** Fila horizontal de chips para un filtro. */
function FilaChips<T>({ titulo, opciones, activa, onCambiar }: { titulo: string; opciones: Opcion<T>[]; activa: number; onCambiar: (i: number) => void }) {
  return (
    <View className="gap-2">
      <Texto variante="etiqueta">{titulo}</Texto>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {opciones.map((o, i) => (
          <Presionable
            key={o.etiqueta}
            onPress={() => {
              haptica.seleccion();
              onCambiar(i);
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected: activa === i }}
            accessibilityLabel={`${titulo}: ${o.etiqueta}`}
            className={`rounded-full border px-3.5 py-1.5 ${activa === i ? 'border-acento bg-acento/10' : 'border-borde'}`}
          >
            <Texto variante="secundario" className={activa === i ? 'text-acento' : 'text-texto'}>
              {o.etiqueta}
            </Texto>
          </Presionable>
        ))}
      </ScrollView>
    </View>
  );
}

const TarjetaPlantilla = memo(function TarjetaPlantilla({ p, onAbrir }: { p: PlantillaResumen; onAbrir: (id: number) => void }) {
  const personas = p.personasMin === p.personasMax ? `${p.personasMin}` : `${p.personasMin} a ${p.personasMax}`;
  return (
    <Presionable
      onPress={() => onAbrir(p.id)}
      accessibilityRole="button"
      accessibilityLabel={`${p.titulo}, ${p.destino}. ${p.duracionDias} días, ${personas} personas, ${pesos(p.costoEstimadoPorPersona)} por persona.`}
      className="gap-3 rounded-xl border border-borde bg-superficie p-4"
    >
      <View className="flex-row items-start gap-3">
        <View className="min-w-0 flex-1">
          <Texto variante="subtitulo" numberOfLines={2}>
            {p.titulo}
          </Texto>
          <View className="mt-1 flex-row items-center gap-1.5">
            <MapPin size={14} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
            <Texto variante="secundario" className="flex-1" numberOfLines={1}>
              {p.destino}
            </Texto>
          </View>
        </View>
        <ChevronRight size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
      </View>
      <View className="flex-row flex-wrap items-center gap-x-4 gap-y-1">
        <View className="flex-row items-center gap-1.5">
          <CalendarDays size={14} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
          <Texto variante="secundario">{p.duracionDias} días</Texto>
        </View>
        <View className="flex-row items-center gap-1.5">
          <Users size={14} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
          <Texto variante="secundario">{personas} personas</Texto>
        </View>
        <Texto variante="secundario" peso="semibold" className="ml-auto text-texto">
          {pesos(p.costoEstimadoPorPersona)} <Texto variante="secundario">por persona</Texto>
        </Texto>
      </View>
    </Presionable>
  );
});

function Separador() {
  return <View className="h-3" />;
}

const clave = (p: PlantillaResumen) => String(p.id);

/** Explorar: catálogo de viajes recomendados (RF-14) con filtros por personas y duración. */
export function ExplorarScreen({ navigation }: PantallaTab<'Explorar'>) {
  const [iPersonas, setIPersonas] = useState(0);
  const [iDuracion, setIDuracion] = useState(0);
  const [refrescando, setRefrescando] = useState(false);
  const filtros: FiltrosCatalogo = { personas: PERSONAS[iPersonas].valor, ...DURACIONES[iDuracion].valor };
  const catalogo = useCatalogo(filtros);

  const abrir = useCallback((id: number) => navigation.navigate('DetallePlantilla', { id }), [navigation]);
  const renderItem = useCallback(({ item }: { item: PlantillaResumen }) => <TarjetaPlantilla p={item} onAbrir={abrir} />, [abrir]);

  const refrescar = async () => {
    setRefrescando(true);
    await catalogo.refetch();
    setRefrescando(false);
  };

  const encabezado = (
    <View className="gap-5 pb-5 pt-4">
      <View>
        <Texto variante="display">Explorar</Texto>
        <Texto variante="secundario" className="mt-1">
          Viajes recomendados para copiar y adaptar.
        </Texto>
      </View>
      <FilaChips titulo="Personas" opciones={PERSONAS} activa={iPersonas} onCambiar={setIPersonas} />
      <FilaChips titulo="Duración" opciones={DURACIONES} activa={iDuracion} onCambiar={setIDuracion} />
    </View>
  );

  const vacio = catalogo.isPending ? (
    <View className="gap-3" accessibilityLabel="Cargando el catálogo">
      <SkeletonTarjetaViaje />
      <SkeletonTarjetaViaje />
    </View>
  ) : catalogo.isError ? (
    <EstadoVacio icono={WifiOff} titulo="No se pudo cargar el catálogo" descripcion={catalogo.error.message} accion={{ titulo: 'Reintentar', onPress: () => catalogo.refetch() }} />
  ) : (
    <EstadoVacio
      icono={Compass}
      titulo="Sin planes con esos filtros"
      descripcion="Prueba con otro número de personas u otra duración."
      accion={{
        titulo: 'Quitar filtros',
        onPress: () => {
          setIPersonas(0);
          setIDuracion(0);
        },
      }}
    />
  );

  return (
    <Fondo>
      <FlatList
        data={catalogo.data ?? []}
        keyExtractor={clave}
        renderItem={renderItem}
        ItemSeparatorComponent={Separador}
        ListHeaderComponent={encabezado}
        ListEmptyComponent={vacio}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        style={{ opacity: catalogo.isPlaceholderData ? 0.6 : 1 }}
        refreshControl={
          <RefreshControl refreshing={refrescando} onRefresh={refrescar} colors={[colores.acento]} tintColor={colores.acento} progressBackgroundColor={colores.superficie} />
        }
      />
    </Fondo>
  );
}
