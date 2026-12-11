import { useIsFocused } from '@react-navigation/native';
import { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';

import { Cuestionario } from '../../components/explore/Cuestionario';

import { EstadoVacio, Fondo, Presionable, SkeletonTarjetaViaje, Texto } from '../../components/ui';
import { CalendarDays, ChevronRight, Compass, MapPin, SlidersHorizontal, Users, WifiOff } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useCatalogo } from '../../hooks/useCatalogo';
import type { PantallaTab } from '../../navigation/tipos';
import { colores, TRAZO_ICONO } from '../../theme';
import { ordenarRecomendaciones, SIN_PREFERENCIAS, usePreferenciasStore, type Preferencias } from '../../store/preferenciasStore';
import type { CategoriaDestino, ClimaViaje, PlantillaResumen } from '../../types/dtos';
import { pesos } from '../../utils/formato';

const NOMBRE_CATEGORIA: Record<CategoriaDestino, string> = {
  Playa: 'Playa',
  Ciudad: 'Ciudad',
  Montana: 'Montaña',
  PuebloMagico: 'Pueblo mágico',
  Desierto: 'Desierto',
};
const NOMBRE_CLIMA: Record<ClimaViaje, string> = { Calor: 'Calor', Templado: 'Templado', Frio: 'Frío' };

/** Resumen corto de lo que se contestó en el cuestionario. */
function resumenPreferencias(p: Preferencias): string {
  const partes = [
    p.personas === null ? null : p.personas === 1 ? 'Solo yo' : `${p.personas} personas`,
    p.clima ? NOMBRE_CLIMA[p.clima] : null,
    p.duracion === 'express' ? 'Exprés' : p.duracion === 'finde' ? 'Fin de semana' : p.duracion === 'largo' ? 'Largo' : null,
    p.presupuesto === null ? null : `hasta ${pesos(p.presupuesto)}`,
    ...p.intereses.map((i) => NOMBRE_CATEGORIA[i]),
  ].filter(Boolean);
  return partes.length ? partes.join(' · ') : 'Sin preferencias: todos los viajes';
}

const TarjetaPlantilla = memo(function TarjetaPlantilla({ p, onAbrir, paraTi }: { p: PlantillaResumen; onAbrir: (id: number) => void; paraTi: boolean }) {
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
          {paraTi || p.categoria ? (
            <View className="mb-1.5 flex-row flex-wrap gap-1.5">
              {paraTi ? (
                <View className="rounded-full bg-acento/15 px-2 py-0.5">
                  <Texto variante="secundario" peso="semibold" className="text-acento" style={{ fontSize: 12 }}>
                    Para ti
                  </Texto>
                </View>
              ) : null}
              {p.categoria ? (
                <View className="rounded-full border border-borde px-2 py-0.5">
                  <Texto variante="secundario" style={{ fontSize: 12 }}>
                    {NOMBRE_CATEGORIA[p.categoria]}
                    {p.clima ? ` · ${NOMBRE_CLIMA[p.clima]}` : ''}
                  </Texto>
                </View>
              ) : null}
            </View>
          ) : null}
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

type Recomendacion = { p: PlantillaResumen; s: number };
const clave = (r: Recomendacion) => String(r.p.id);

/**
 * Explorar: "Viajes recomendados" (RF-14). Al entrar ofrece un mini cuestionario que se puede saltar
 * (personas, clima, tipo de viaje, presupuesto e intereses); con las respuestas se ordena el catálogo.
 */
export function ExplorarScreen({ navigation }: PantallaTab<'Explorar'>) {
  const [refrescando, setRefrescando] = useState(false);
  const catalogo = useCatalogo({});
  const { preferencias, respondido, guardar, saltar } = usePreferenciasStore();
  const enfocada = useIsFocused();
  const [ajustando, setAjustando] = useState(false);
  const mostrarCuestionario = enfocada && (!respondido || ajustando);
  const hayPreferencias = resumenPreferencias(preferencias) !== resumenPreferencias(SIN_PREFERENCIAS);

  const lista = useMemo(() => ordenarRecomendaciones(catalogo.data ?? [], preferencias), [catalogo.data, preferencias]);

  const abrir = useCallback((id: number) => navigation.navigate('DetallePlantilla', { id }), [navigation]);
  const renderItem = useCallback(
    ({ item }: { item: Recomendacion }) => <TarjetaPlantilla p={item.p} onAbrir={abrir} paraTi={hayPreferencias && item.s >= 5} />,
    [abrir, hayPreferencias],
  );

  const refrescar = async () => {
    setRefrescando(true);
    await catalogo.refetch();
    setRefrescando(false);
  };

  const encabezado = (
    <View className="gap-4 pb-5 pt-4">
      <View>
        <Texto variante="display">Viajes recomendados</Texto>
        <Texto variante="secundario" className="mt-1">
          Planes por México para copiar y adaptar.
        </Texto>
      </View>
      <Presionable
        onPress={() => {
          haptica.seleccion();
          setAjustando(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={`Tus preferencias: ${resumenPreferencias(preferencias)}. Toca para cambiarlas.`}
        className="flex-row items-center gap-3 rounded-xl border border-borde bg-superficie px-4 py-3"
      >
        <SlidersHorizontal size={18} color={colores.acento} strokeWidth={TRAZO_ICONO} />
        <View className="min-w-0 flex-1">
          <Texto variante="etiqueta">Tus preferencias</Texto>
          <Texto numberOfLines={2}>{resumenPreferencias(preferencias)}</Texto>
        </View>
        <Texto variante="secundario" peso="semibold" className="text-acento">
          Cambiar
        </Texto>
      </Presionable>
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
    <EstadoVacio icono={Compass} titulo="El catálogo está vacío" descripcion="Pronto habrá viajes recomendados." />
  );

  return (
    <Fondo>
      <FlatList
        data={lista}
        keyExtractor={clave}
        renderItem={renderItem}
        ItemSeparatorComponent={Separador}
        ListHeaderComponent={encabezado}
        ListEmptyComponent={vacio}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refrescando} onRefresh={refrescar} colors={[colores.acento]} tintColor={colores.acento} progressBackgroundColor={colores.superficie} />
        }
      />
      {mostrarCuestionario ? (
        <Cuestionario
          visible
          inicial={preferencias}
          onListo={(p) => {
            guardar(p);
            setAjustando(false);
          }}
          onSaltar={() => {
            if (!respondido) saltar();
            setAjustando(false);
          }}
        />
      ) : null}
    </Fondo>
  );
}
