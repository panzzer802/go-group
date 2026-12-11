import { zodResolver } from '@hookform/resolvers/zod';
import { addDays, startOfToday } from 'date-fns';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { FlatList, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import {
  AvisoError,
  BotonAnimado,
  CampoFecha,
  CampoTexto,
  Encabezado,
  EstadoVacio,
  Fondo,
  PestanasAnimadas,
  Skeleton,
  Texto,
  type OpcionPestana,
} from '../../components/ui';
import { CalendarDays, Check, Compass, MapPin, User, Users, Wallet, type LucideIcon } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { usePlantilla, useUsarPlantilla } from '../../hooks/useCatalogo';
import { usePreferenciasStore } from '../../store/preferenciasStore';
import type { PantallaRaiz } from '../../navigation/tipos';
import { usarPlantillaSchema, type UsarPlantillaForm } from '../../schemas/votacionSchemas';
import { colores, TRAZO_ICONO } from '../../theme';
import type { ActividadPlantilla, PlantillaDetalle, TipoViaje } from '../../types/dtos';
import { fechaLarga, fechaParaApi, pesos } from '../../utils/formato';

type Fila = { tipo: 'dia'; dia: number } | { tipo: 'actividad'; actividad: ActividadPlantilla };

const OPCIONES_TIPO: OpcionPestana<TipoViaje>[] = [
  { valor: 'Grupal', etiqueta: 'Grupal', icono: Users },
  { valor: 'Individual', etiqueta: 'Individual', icono: User },
];

function Dato({ icono: Icono, texto }: { icono: LucideIcon; texto: string }) {
  return (
    <View className="flex-row items-center gap-2">
      <Icono size={16} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
      <Texto variante="secundario" className="text-texto">
        {texto}
      </Texto>
    </View>
  );
}

/** Formulario "Usar esta plantilla": nombre, tipo y fecha de salida; el regreso se calcula con la duración. */
function UsarPlantilla({ plantilla, onCreado }: { plantilla: PlantillaDetalle; onCreado: (viajeId: number) => void }) {
  const usar = useUsarPlantilla(plantilla.id);
  const [errorApi, setErrorApi] = useState<string | null>(null);
  const [intentos, setIntentos] = useState(0);
  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<UsarPlantillaForm>({
    resolver: zodResolver(usarPlantillaSchema),
    defaultValues: { nombre: '', tipo: plantilla.personasMax > 1 ? 'Grupal' : 'Individual' },
  });
  const inicio = watch('fechaInicio');

  const enviar = handleSubmit(
    (d) => {
      setErrorApi(null);
      usar.mutate(
        {
          nombre: d.nombre.trim() || null,
          tipo: d.tipo,
          fechaInicio: fechaParaApi(d.fechaInicio),
          // Las personas del cuestionario de Explorar, dentro del rango de la plantilla.
          numeroPersonas: Math.min(plantilla.personasMax, Math.max(plantilla.personasMin, usePreferenciasStore.getState().preferencias.personas ?? plantilla.personasMin)),
        },
        {
          onSuccess: (viaje) => {
            haptica.exito();
            onCreado(viaje.id);
          },
          onError: (e) => {
            haptica.error();
            setErrorApi(e.message);
            setIntentos((n) => n + 1);
          },
        },
      );
    },
    () => {
      haptica.error();
      setIntentos((n) => n + 1);
    },
  );

  return (
    <View className="mt-8 gap-4 rounded-xl border border-borde bg-superficie p-4">
      <Texto variante="subtitulo">Usar esta plantilla</Texto>
      <Controller
        control={control}
        name="nombre"
        render={({ field }) => (
          <CampoTexto etiqueta="Nombre del viaje (opcional)" placeholder={plantilla.titulo} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.nombre?.message} sacudir={intentos} maxLength={80} />
        )}
      />
      <Controller
        control={control}
        name="tipo"
        render={({ field }) => <PestanasAnimadas opciones={OPCIONES_TIPO} valor={field.value} onCambiar={field.onChange} />}
      />
      <Controller
        control={control}
        name="fechaInicio"
        render={({ field }) => (
          <CampoFecha etiqueta="Salida" valor={field.value} onCambiar={field.onChange} minimo={startOfToday()} error={errors.fechaInicio?.message} sacudir={intentos} />
        )}
      />
      {inicio ? (
        <Texto variante="secundario">
          Regreso: <Texto variante="secundario" className="capitalize text-texto">{fechaLarga(addDays(inicio, plantilla.duracionDias - 1))}</Texto>
        </Texto>
      ) : null}
      <AvisoError mensaje={errorApi} sacudir={intentos} />
      <BotonAnimado titulo="Crear mi viaje" icono={Check} onPress={enviar} cargando={usar.isPending} />
      <Texto variante="secundario" className="text-texto-3">
        Se copian las {plantilla.actividades.length} actividades al itinerario; puedes editarlas después.
      </Texto>
    </View>
  );
}

/** Detalle de una plantilla del catálogo (RF-14): datos, actividades por día y "Usar esta plantilla". */
export function DetallePlantillaScreen({ navigation, route }: PantallaRaiz<'DetallePlantilla'>) {
  const plantilla = usePlantilla(route.params.id);
  const p = plantilla.data;

  // Actividades con un encabezado por día, en una sola lista virtualizada.
  const filas = useMemo<Fila[]>(() => {
    if (!p) return [];
    const salida: Fila[] = [];
    for (const a of p.actividades) {
      const anterior = salida[salida.length - 1];
      if (!anterior || (anterior.tipo === 'actividad' && anterior.actividad.dia !== a.dia)) salida.push({ tipo: 'dia', dia: a.dia });
      salida.push({ tipo: 'actividad', actividad: a });
    }
    return salida;
  }, [p]);

  const cuerpo = () => {
    if (plantilla.isPending) {
      return (
        <View className="gap-4 px-5 pt-4" accessibilityLabel="Cargando la plantilla">
          <Skeleton alto={30} ancho="80%" />
          <Skeleton alto={14} ancho="50%" />
          <Skeleton alto={90} redondeo={12} />
          <Skeleton alto={48} />
          <Skeleton alto={48} />
        </View>
      );
    }
    if (plantilla.isError || !p) {
      return (
        <View className="flex-1 justify-center px-5">
          <EstadoVacio icono={Compass} titulo="No se pudo abrir el plan" descripcion={plantilla.error?.message} accion={{ titulo: 'Reintentar', onPress: () => plantilla.refetch() }} />
        </View>
      );
    }
    const personas = p.personasMin === p.personasMax ? `${p.personasMin} personas` : `${p.personasMin} a ${p.personasMax} personas`;
    return (
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <FlatList
          data={filas}
          keyExtractor={(f) => (f.tipo === 'dia' ? `d${f.dia}` : `a${f.actividad.id}`)}
          renderItem={({ item }) =>
            item.tipo === 'dia' ? (
              <Texto variante="etiqueta" className="pb-1 pt-5">
                Día {item.dia}
              </Texto>
            ) : (
              <View className="flex-row gap-3 border-b border-borde py-3">
                <Texto peso="semibold" className="w-12 text-acento">
                  {item.actividad.hora ? item.actividad.hora.slice(0, 5) : '--:--'}
                </Texto>
                <Texto className="flex-1">{item.actividad.titulo}</Texto>
                {item.actividad.costoEstimado ? <Texto variante="secundario">{pesos(item.actividad.costoEstimado)}</Texto> : null}
              </View>
            )
          }
          ListHeaderComponent={
            <View className="gap-4 pt-2">
              <View>
                <Texto variante="display">{p.titulo}</Texto>
                <View className="mt-2 flex-row items-center gap-1.5">
                  <MapPin size={16} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
                  <Texto variante="secundario">{p.destino}</Texto>
                </View>
              </View>
              <View className="gap-2.5 rounded-xl border border-borde bg-superficie p-4">
                <Dato icono={CalendarDays} texto={`${p.duracionDias} días`} />
                <Dato icono={Users} texto={personas} />
                <Dato icono={Wallet} texto={`${pesos(p.costoEstimadoPorPersona)} por persona (estimado)`} />
              </View>
              {p.descripcion ? <Texto variante="secundario">{p.descripcion}</Texto> : null}
            </View>
          }
          ListFooterComponent={
            <UsarPlantilla plantilla={p} onCreado={(id) => navigation.replace('Viaje', { screen: 'DetalleViaje', params: { id } })} />
          }
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      </KeyboardAvoidingView>
    );
  };

  return (
    <Fondo>
      <Encabezado titulo="Plan recomendado" onAtras={() => navigation.goBack()} />
      {cuerpo()}
    </Fondo>
  );
}
