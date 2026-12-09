import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigation } from '@react-navigation/native';
import { addDays, format } from 'date-fns';
import { es } from 'date-fns/locale';
import * as Network from 'expo-network';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { haptica } from '../../hooks/haptica';
import { useActividades, useEliminarActividad, useGuardarActividad, useNotas } from '../../hooks/useItinerario';
import { actividadSchema, type ActividadForm } from '../../schemas/itinerarioSchemas';
import { useAppStore } from '../../store/appStore';
import { colores, TRAZO_ICONO } from '../../theme';
import type { Actividad, ActividadPeticion, ViajeDetalle } from '../../types/dtos';
import { duracionDias, fechaDesdeApi, fechaParaApi, pesos } from '../../utils/formato';
import { fallaDePantalla } from '../../utils/errores';
import { MAPAS_DISPONIBLES } from '../../utils/mapa';
import { BotonAnimado, CampoFecha, CampoHora, CampoTexto, EstadoVacio, PestanasAnimadas, Presionable, Skeleton, Texto } from '../ui';
import { ChevronRight, CloudOff, List, Map as IconoMapa, MapPin, MessageSquare, Pencil, Plus, Sparkles, Trash2 } from '../ui/iconos';
import { LimiteMapa, MapaDelDia } from './MapaDelDia';

/** Días del viaje como 'yyyy-MM-dd'. */
function diasDelViaje(inicio: string, fin: string): string[] {
  const primero = fechaDesdeApi(inicio);
  return Array.from({ length: duracionDias(inicio, fin) }, (_, i) => fechaParaApi(addDays(primero, i)));
}

/** Tira horizontal de días: "Día 1 · sáb 12". */
function TiraDias({ dias, seleccion, onCambiar }: { dias: string[]; seleccion: string; onCambiar: (d: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {dias.map((d, i) => {
        const activo = d === seleccion;
        const fecha = fechaDesdeApi(d);
        return (
          <Presionable
            key={d}
            onPress={() => {
              haptica.seleccion();
              onCambiar(d);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: activo }}
            accessibilityLabel={`Día ${i + 1}, ${format(fecha, "EEEE d 'de' MMMM", { locale: es })}`}
            className={`min-w-[64px] items-center rounded-xl border px-3 py-2 ${activo ? 'border-acento bg-acento/10' : 'border-borde'}`}
          >
            <Texto variante="etiqueta" className={activo ? 'text-acento' : undefined}>
              Día {i + 1}
            </Texto>
            <Texto peso="semibold" className={`mt-0.5 ${activo ? 'text-acento' : ''}`}>
              {format(fecha, 'EEE d', { locale: es })}
            </Texto>
          </Presionable>
        );
      })}
    </ScrollView>
  );
}

const formularioVacio: Omit<ActividadForm, 'fecha'> = { titulo: '', hora: '', lugar: '', costo: '', descripcion: '', latitud: null, longitud: null };

function desdeActividad(a: Actividad): ActividadForm {
  return {
    fecha: fechaDesdeApi(a.fecha),
    titulo: a.titulo,
    hora: a.horaInicio ? a.horaInicio.slice(0, 5) : '',
    lugar: a.lugar ?? '',
    costo: a.costoEstimado != null ? String(a.costoEstimado) : '',
    descripcion: a.descripcion ?? '',
    latitud: a.latitud,
    longitud: a.longitud,
  };
}

/** Formulario para crear o editar una actividad del día seleccionado (React Hook Form + Zod). */
function FormularioActividad({
  viaje,
  fecha,
  actividad,
  onListo,
}: {
  viaje: ViajeDetalle;
  fecha: string;
  actividad: Actividad | null;
  onListo: () => void;
}) {
  const guardar = useGuardarActividad(viaje.id);
  const [errorApi, setErrorApi] = useState<string | null>(null);
  const [intentos, setIntentos] = useState(0);
  const navigation = useNavigation();
  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    watch,
    formState: { errors },
  } = useForm<ActividadForm>({
    resolver: zodResolver(actividadSchema),
    defaultValues: actividad ? desdeActividad(actividad) : { ...formularioVacio, fecha: fechaDesdeApi(fecha) },
  });
  const latitud = watch('latitud');
  const longitud = watch('longitud');

  // Ubicación que regresa del selector de mapa (RF-18). Si el lugar está vacío, toma el nombre encontrado.
  const ubicacionElegida = useAppStore((s) => s.ubicacionElegida);
  const elegirUbicacion = useAppStore((s) => s.elegirUbicacion);
  useEffect(() => {
    if (!ubicacionElegida) return;
    setValue('latitud', ubicacionElegida.latitud);
    setValue('longitud', ubicacionElegida.longitud);
    if (ubicacionElegida.nombre && !getValues('lugar').trim()) setValue('lugar', ubicacionElegida.nombre.slice(0, 150));
    elegirUbicacion(null);
  }, [ubicacionElegida, setValue, getValues, elegirUbicacion]);

  const abrirSelector = () =>
    navigation.navigate('Viaje', {
      screen: 'SelectorUbicacion',
      params: { viajeId: viaje.id, latitud: latitud ?? undefined, longitud: longitud ?? undefined, lugar: getValues('lugar').trim() || undefined },
    });

  const enviar = handleSubmit(
    (d) => {
      setErrorApi(null);
      const datos: ActividadPeticion = {
        titulo: d.titulo.trim(),
        descripcion: d.descripcion.trim() || null,
        fecha: fechaParaApi(d.fecha),
        horaInicio: d.hora ? `${d.hora}:00` : null,
        lugar: d.lugar.trim() || null,
        costoEstimado: d.costo.trim() ? Number(d.costo.trim().replace(',', '.')) : null,
        latitud: d.latitud,
        longitud: d.longitud,
      };
      guardar.mutate(
        { id: actividad?.id, datos },
        {
          onSuccess: () => {
            haptica.exito();
            onListo();
          },
          onError: (e) => {
            haptica.error();
            setErrorApi(e.message);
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
    <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} className="gap-3 rounded-2xl border border-borde bg-superficie p-4">
      <Texto variante="subtitulo">{actividad ? 'Editar actividad' : 'Nueva actividad'}</Texto>
      <Controller
        control={control}
        name="titulo"
        render={({ field }) => (
          <CampoTexto etiqueta="Título" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} placeholder="Playa Olas Altas" maxLength={100} error={errors.titulo?.message} sacudir={intentos} />
        )}
      />
      {actividad ? (
        <Controller
          control={control}
          name="fecha"
          render={({ field }) => (
            <CampoFecha etiqueta="Día" valor={field.value} onCambiar={field.onChange} minimo={fechaDesdeApi(viaje.fechaInicio)} maximo={fechaDesdeApi(viaje.fechaFin)} />
          )}
        />
      ) : null}
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Controller
            control={control}
            name="hora"
            render={({ field }) => <CampoHora etiqueta="Hora" valor={field.value} onCambiar={field.onChange} error={errors.hora?.message} sacudir={intentos} />}
          />
        </View>
        <View className="flex-1">
          <Controller
            control={control}
            name="costo"
            render={({ field }) => (
              <CampoTexto etiqueta="Costo estimado" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} placeholder="0" keyboardType="decimal-pad" error={errors.costo?.message} sacudir={intentos} />
            )}
          />
        </View>
      </View>
      <Controller
        control={control}
        name="lugar"
        render={({ field }) => (
          <CampoTexto etiqueta="Lugar" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} placeholder="Malecón" icono={MapPin} maxLength={150} error={errors.lugar?.message} />
        )}
      />
      <Presionable
        onPress={abrirSelector}
        accessibilityRole="button"
        accessibilityLabel={latitud != null ? 'Cambiar la ubicación en el mapa' : 'Agregar ubicación en el mapa, opcional'}
        className="flex-row items-center gap-3 rounded-xl border border-borde bg-fondo px-4 py-3"
      >
        <IconoMapa size={18} color={latitud != null ? colores.acento : colores.texto3} strokeWidth={TRAZO_ICONO} />
        <View className="min-w-0 flex-1">
          <Texto>{latitud != null ? 'Ubicación en el mapa' : 'Agregar ubicación en el mapa'}</Texto>
          <Texto variante="secundario">{latitud != null && longitud != null ? `${latitud.toFixed(4)}, ${longitud.toFixed(4)}` : 'Opcional'}</Texto>
        </View>
        <ChevronRight size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
      </Presionable>
      <Controller
        control={control}
        name="descripcion"
        render={({ field }) => (
          <CampoTexto etiqueta="Descripción" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} placeholder="Opcional" maxLength={500} multiline error={errors.descripcion?.message} />
        )}
      />
      {errorApi ? (
        <Texto variante="secundario" className="text-peligro">
          {errorApi}
        </Texto>
      ) : null}
      <View className="flex-row gap-3">
        <View className="flex-1">
          <BotonAnimado titulo="Cancelar" variante="secundario" onPress={onListo} />
        </View>
        <View className="flex-1">
          <BotonAnimado titulo="Guardar" onPress={enviar} cargando={guardar.isPending} />
        </View>
      </View>
    </Animated.View>
  );
}

function FilaActividad({
  actividad,
  grupal,
  puedeModificar,
  onEditar,
  onEliminar,
  onNotas,
}: {
  actividad: Actividad;
  grupal: boolean;
  puedeModificar: boolean;
  onEditar: () => void;
  onEliminar: () => void;
  onNotas: () => void;
}) {
  const a = actividad;
  // En un viaje individual no se dice quién la creó: siempre eres tú (RF-17).
  const meta = [a.costoEstimado != null ? pesos(a.costoEstimado) : null, grupal ? `por ${a.creadoPorNombre.split(' ')[0]}` : null]
    .filter(Boolean)
    .join(' · ');
  return (
    <Animated.View layout={LinearTransition} entering={FadeIn.duration(200)} className="flex-row gap-3 border-b border-borde py-3.5">
      <Texto peso="semibold" className="w-12 text-acento">
        {a.horaInicio ? a.horaInicio.slice(0, 5) : '--:--'}
      </Texto>
      <View className="min-w-0 flex-1">
        <Texto peso="semibold" numberOfLines={2}>
          {a.titulo}
        </Texto>
        {a.lugar ? (
          <Texto variante="secundario" numberOfLines={1}>
            {a.lugar}
          </Texto>
        ) : null}
        {a.descripcion ? (
          <Texto variante="secundario" className="mt-1" numberOfLines={3}>
            {a.descripcion}
          </Texto>
        ) : null}
        {meta ? (
          <Texto variante="secundario" className="mt-1 text-texto-3">
            {meta}
          </Texto>
        ) : null}
        <View className="mt-2 flex-row items-center gap-4">
          <Presionable onPress={onNotas} accessibilityRole="button" accessibilityLabel={`Notas de ${a.titulo}`} className="flex-row items-center gap-1.5">
            <MessageSquare size={16} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
            <Texto variante="secundario">{a.totalNotas === 1 ? '1 nota' : `${a.totalNotas} notas`}</Texto>
          </Presionable>
          {puedeModificar ? (
            <>
              <Presionable onPress={onEditar} accessibilityRole="button" accessibilityLabel={`Editar ${a.titulo}`} className="flex-row items-center gap-1.5">
                <Pencil size={16} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
                <Texto variante="secundario">Editar</Texto>
              </Presionable>
              <Presionable onPress={onEliminar} accessibilityRole="button" accessibilityLabel={`Eliminar ${a.titulo}`} className="flex-row items-center gap-1.5">
                <Trash2 size={16} color={colores.peligro} strokeWidth={TRAZO_ICONO} />
                <Texto variante="secundario" className="text-peligro">
                  Eliminar
                </Texto>
              </Presionable>
            </>
          ) : null}
        </View>
      </View>
    </Animated.View>
  );
}

/** Acceso a las notas generales del día (las que no son de una actividad). */
function FilaNotasDia({ viajeId, dia, onAbrir }: { viajeId: number; dia: string; onAbrir: () => void }) {
  const notas = useNotas(viajeId, { fecha: dia });
  const total = notas.data?.length;
  const detalle = total === undefined ? '' : total === 0 ? 'Ninguna' : total === 1 ? '1 nota' : `${total} notas`;
  return (
    <Presionable
      onPress={onAbrir}
      accessibilityRole="button"
      accessibilityLabel={`Notas del día${detalle ? `, ${detalle}` : ''}`}
      className="mb-2 flex-row items-center gap-3 rounded-xl border border-borde bg-superficie px-4 py-3"
    >
      <MessageSquare size={18} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
      <Texto className="flex-1">Notas del día</Texto>
      <Texto variante="secundario">{detalle}</Texto>
      <ChevronRight size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
    </Presionable>
  );
}

/** Pestaña Itinerario (RF-07 y RF-08): tira de días, notas del día, actividades y formulario. */
export function PestanaItinerario({ viaje, miId }: { viaje: ViajeDetalle; miId: number }) {
  const navigation = useNavigation();
  const dias = useMemo(() => diasDelViaje(viaje.fechaInicio, viaje.fechaFin), [viaje.fechaInicio, viaje.fechaFin]);
  // Con el viaje en curso se abre en el día de hoy.
  const [diaElegido, setDia] = useState(() => fechaParaApi(new Date()));
  // Si cambian las fechas del viaje, el día elegido puede ya no existir.
  const dia = dias.includes(diaElegido) ? diaElegido : dias[0];
  const [formulario, setFormulario] = useState<{ actividad: Actividad | null } | null>(null);
  const actividades = useActividades(viaje.id);
  const eliminar = useEliminarActividad(viaje.id);
  const soyOrganizador = viaje.miRol === 'Organizador';
  const grupal = viaje.tipo === 'Grupal';
  // Mapa del día (RF-18). Sin internet, o si el mapa nativo falla, se queda la lista con un aviso.
  const [vista, setVista] = useState<'lista' | 'mapa'>('lista');
  const [falloMapa, setFalloMapa] = useState(!MAPAS_DISPONIBLES);
  const red = Network.useNetworkState();
  const sinInternet = red.isConnected === false || red.isInternetReachable === false;

  const delDia = (actividades.data ?? []).filter((a) => a.fecha.slice(0, 10) === dia);

  const abrirNotas = (params: { actividadId?: number; fecha?: string; titulo: string }) =>
    navigation.navigate('Viaje', { screen: 'Notas', params: { viajeId: viaje.id, miRol: viaje.miRol, grupal, ...params } });

  const confirmarEliminar = (a: Actividad) => {
    haptica.aviso();
    Alert.alert('Eliminar actividad', `Se borrará "${a.titulo}" junto con sus notas.`, [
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
  };

  return (
    <View>
      <TiraDias
        dias={dias}
        seleccion={dia}
        onCambiar={(d) => {
          setDia(d);
          setFormulario(null);
        }}
      />

      <View className="mt-5">
        <FilaNotasDia
          viajeId={viaje.id}
          dia={dia}
          onAbrir={() =>
            abrirNotas({ fecha: dia, titulo: `Día ${dias.indexOf(dia) + 1} · ${format(fechaDesdeApi(dia), "EEEE d 'de' MMMM", { locale: es })}` })
          }
        />
        {delDia.length > 0 ? (
          <View className="mb-3">
            <PestanasAnimadas<'lista' | 'mapa'>
              opciones={[
                { valor: 'lista', etiqueta: 'Lista', icono: List },
                { valor: 'mapa', etiqueta: 'Mapa', icono: IconoMapa },
              ]}
              valor={vista}
              onCambiar={setVista}
            />
          </View>
        ) : null}
        {actividades.isPending ? (
          <View className="gap-3">
            <Skeleton alto={64} redondeo={12} />
            <Skeleton alto={64} redondeo={12} />
          </View>
        ) : fallaDePantalla(actividades) ? (
          <EstadoVacio icono={IconoMapa} titulo="No se pudo cargar el itinerario" descripcion={actividades.error.message} accion={{ titulo: 'Reintentar', onPress: () => actividades.refetch() }} />
        ) : delDia.length === 0 && !formulario ? (
          <EstadoVacio icono={IconoMapa} titulo="Sin actividades este día" descripcion={grupal ? 'Agrega la primera para que todos sepan el plan.' : 'Agrega la primera actividad de tu día.'} />
        ) : vista === 'mapa' && !sinInternet && !falloMapa ? (
          <LimiteMapa onFalla={() => setFalloMapa(true)}>
            <MapaDelDia actividades={delDia} onNotas={(a) => abrirNotas({ actividadId: a.id, titulo: a.titulo })} />
          </LimiteMapa>
        ) : (
          <>
            {vista === 'mapa' ? (
              <View className="mb-2 flex-row items-center gap-2 rounded-xl border border-borde bg-superficie px-4 py-3" accessibilityLiveRegion="polite">
                <CloudOff size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
                <Texto variante="secundario" className="flex-1">
                  {falloMapa ? 'El mapa no está disponible en este celular. Aquí está la lista del día.' : 'Sin internet: el mapa no se puede mostrar. Aquí está la lista del día.'}
                </Texto>
              </View>
            ) : null}
            {delDia.map((a) => (
              <FilaActividad
                key={a.id}
                actividad={a}
                grupal={grupal}
                puedeModificar={soyOrganizador || a.creadoPorId === miId}
                onEditar={() => setFormulario({ actividad: a })}
                onEliminar={() => confirmarEliminar(a)}
                onNotas={() => abrirNotas({ actividadId: a.id, titulo: a.titulo })}
              />
            ))}
          </>
        )}
      </View>

      <View className="mt-4">
        {formulario ? (
          <FormularioActividad
            key={formulario.actividad?.id ?? `nueva-${dia}`}
            viaje={viaje}
            fecha={dia}
            actividad={formulario.actividad}
            onListo={() => setFormulario(null)}
          />
        ) : (
          <View className="gap-3">
            <BotonAnimado titulo="Agregar actividad" icono={Plus} variante="secundario" onPress={() => setFormulario({ actividad: null })} />
            <BotonAnimado
              titulo="Proponer con IA"
              icono={Sparkles}
              variante="secundario"
              onPress={() => navigation.navigate('Viaje', { screen: 'ItinerarioIA', params: { viajeId: viaje.id, dia } })}
            />
          </View>
        )}
      </View>
    </View>
  );
}
