import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigation } from '@react-navigation/native';
import { addDays, format } from 'date-fns';
import { es } from 'date-fns/locale';
import * as Network from 'expo-network';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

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
import { ChevronDown, ChevronRight, CloudOff, List, Map as IconoMapa, MapPin, MessageSquare, Pencil, Plus, Sparkles, Trash2 } from '../ui/iconos';
import { LimiteMapa, MapaDelDia } from './MapaDelDia';

/** Días del viaje como 'yyyy-MM-dd'. */
function diasDelViaje(inicio: string, fin: string): string[] {
  const primero = fechaDesdeApi(inicio);
  return Array.from({ length: duracionDias(inicio, fin) }, (_, i) => fechaParaApi(addDays(primero, i)));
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
    <Animated.View style={{ backgroundColor: colores.superficie }} entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} className="gap-3 rounded-2xl border border-borde p-4">
      <Texto variante="subtitulo">{actividad ? 'Editar actividad' : 'Nueva actividad'}</Texto>
      <Controller
        control={control}
        name="titulo"
        render={({ field }) => (
          <CampoTexto etiqueta="Título" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} maxLength={100} error={errors.titulo?.message} sacudir={intentos} />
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
          <CampoTexto etiqueta="Lugar" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} icono={MapPin} maxLength={150} error={errors.lugar?.message} />
        )}
      />
      {/* Ubicación en el mapa (RF-18): con etiqueta propia, como los demás campos, y marcada como opcional. */}
      <View className="gap-2">
        <View className="flex-row items-center justify-between">
          <Texto variante="etiqueta">Ubicación en el mapa</Texto>
          <Texto variante="secundario" className="text-texto-3">
            Opcional
          </Texto>
        </View>
        <Presionable
          onPress={abrirSelector}
          accessibilityRole="button"
          accessibilityLabel={latitud != null ? 'Cambiar la ubicación en el mapa' : 'Elegir la ubicación en el mapa, opcional'}
          className={`flex-row items-center gap-3 rounded-xl border px-4 py-3 ${latitud != null ? 'border-acento bg-acento/10' : 'border-dashed border-acento/60'}`}
        >
          <MapPin size={18} color={colores.acento} strokeWidth={TRAZO_ICONO} />
          <View className="min-w-0 flex-1">
            <Texto peso="semibold" className="text-acento">
              {latitud != null ? 'Ubicación elegida' : 'Elegir en el mapa'}
            </Texto>
            {latitud != null && longitud != null ? (
              <Texto variante="secundario">{`${latitud.toFixed(4)}, ${longitud.toFixed(4)} · Toca para cambiarla`}</Texto>
            ) : null}
          </View>
          <ChevronRight size={18} color={colores.acento} strokeWidth={TRAZO_ICONO} />
        </Presionable>
      </View>
      <Controller
        control={control}
        name="descripcion"
        render={({ field }) => (
          <CampoTexto etiqueta="Descripción (opcional)" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} maxLength={500} multiline error={errors.descripcion?.message} />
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

/** Contenido de un día desplegado: notas del día, lista o mapa, actividades y formulario. */
function ContenidoDia({
  viaje,
  miId,
  dia,
  numero,
  delDia,
  cargando,
  error,
  onReintentar,
  abrirNotas,
  confirmarEliminar,
}: {
  viaje: ViajeDetalle;
  miId: number;
  dia: string;
  numero: number;
  delDia: Actividad[];
  cargando: boolean;
  error: string | null;
  onReintentar: () => void;
  abrirNotas: (params: { actividadId?: number; fecha?: string; titulo: string }) => void;
  confirmarEliminar: (a: Actividad) => void;
}) {
  const soyOrganizador = viaje.miRol === 'Organizador';
  const grupal = viaje.tipo === 'Grupal';
  const [formulario, setFormulario] = useState<{ actividad: Actividad | null } | null>(null);
  // Mapa del día (RF-18). Sin internet, o si el mapa nativo falla, se queda la lista con un aviso.
  const [vista, setVista] = useState<'lista' | 'mapa'>('lista');
  const [falloMapa, setFalloMapa] = useState(!MAPAS_DISPONIBLES);
  const red = Network.useNetworkState();
  const sinInternet = red.isConnected === false || red.isInternetReachable === false;

  return (
    <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(120)} className="pb-4 pt-1">
      <FilaNotasDia
        viajeId={viaje.id}
        dia={dia}
        onAbrir={() => abrirNotas({ fecha: dia, titulo: `Día ${numero} · ${format(fechaDesdeApi(dia), "EEEE d 'de' MMMM", { locale: es })}` })}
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
      {cargando ? (
        <View className="gap-3">
          <Skeleton alto={64} redondeo={12} />
          <Skeleton alto={64} redondeo={12} />
        </View>
      ) : error ? (
        <EstadoVacio icono={IconoMapa} titulo="No se pudo cargar el itinerario" descripcion={error} accion={{ titulo: 'Reintentar', onPress: onReintentar }} />
      ) : delDia.length === 0 && !formulario ? (
        <Texto variante="secundario" className="py-2">
          {grupal ? 'Sin actividades este día. Agrega la primera para que todos sepan el plan.' : 'Sin actividades este día.'}
        </Texto>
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

      <View className="mt-3">
        {formulario ? (
          <FormularioActividad
            key={formulario.actividad?.id ?? `nueva-${dia}`}
            viaje={viaje}
            fecha={dia}
            actividad={formulario.actividad}
            onListo={() => setFormulario(null)}
          />
        ) : (
          <BotonAnimado titulo="Agregar actividad" icono={Plus} variante="secundario" compacto onPress={() => setFormulario({ actividad: null })} />
        )}
      </View>
    </Animated.View>
  );
}

/** Encabezado de un día: número, fecha, cuántas actividades tiene y la flecha que gira al desplegar. */
function EncabezadoDia({ numero, dia, total, abierto, esHoy, onPress }: { numero: number; dia: string; total: number; abierto: boolean; esHoy: boolean; onPress: () => void }) {
  const giro = useSharedValue(abierto ? 1 : 0);
  useEffect(() => {
    giro.value = withTiming(abierto ? 1 : 0, { duration: 200 });
  }, [abierto, giro]);
  const estiloFlecha = useAnimatedStyle(() => ({ transform: [{ rotate: `${giro.value * 180}deg` }] }));
  const fecha = format(fechaDesdeApi(dia), "EEEE d 'de' MMMM", { locale: es });
  return (
    <Presionable
      onPress={() => {
        haptica.seleccion();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ expanded: abierto }}
      accessibilityLabel={`Día ${numero}, ${fecha}, ${total === 1 ? '1 actividad' : `${total} actividades`}`}
      className="flex-row items-center gap-3 py-4"
    >
      <View className={`h-10 w-10 items-center justify-center rounded-full border ${abierto || esHoy ? 'border-acento bg-acento/10' : 'border-borde'}`}>
        <Texto peso="semibold" className={abierto || esHoy ? 'text-acento' : ''}>
          {numero}
        </Texto>
      </View>
      <View className="min-w-0 flex-1">
        <Texto peso="semibold" numberOfLines={1}>
          Día {numero}
          {esHoy ? <Texto className="text-acento"> · Hoy</Texto> : null}
        </Texto>
        <Texto variante="secundario" numberOfLines={1}>
          {fecha.charAt(0).toUpperCase() + fecha.slice(1)} · {total === 0 ? 'Sin actividades' : total === 1 ? '1 actividad' : `${total} actividades`}
        </Texto>
      </View>
      <Animated.View style={estiloFlecha}>
        <ChevronDown size={20} color={abierto ? colores.acento : colores.texto3} strokeWidth={TRAZO_ICONO} />
      </Animated.View>
    </Presionable>
  );
}

/**
 * Pestaña Itinerario (RF-07 y RF-08). Arriba, "Planeador IA" (RF-23). Abajo, los días plegados:
 * al tocar uno se despliega su contenido (notas, lista o mapa, actividades) y al tocarlo otra vez
 * se pliega. Se pueden tener varios abiertos a la vez.
 */
export function PestanaItinerario({ viaje, miId }: { viaje: ViajeDetalle; miId: number }) {
  const navigation = useNavigation();
  const dias = useMemo(() => diasDelViaje(viaje.fechaInicio, viaje.fechaFin), [viaje.fechaInicio, viaje.fechaFin]);
  const hoy = fechaParaApi(new Date());
  const [abiertos, setAbiertos] = useState<string[]>([]);
  const actividades = useActividades(viaje.id);
  const eliminar = useEliminarActividad(viaje.id);
  const grupal = viaje.tipo === 'Grupal';

  const porDia = useMemo(() => {
    const m = new Map<string, Actividad[]>();
    for (const a of actividades.data ?? []) {
      const d = a.fecha.slice(0, 10);
      m.set(d, [...(m.get(d) ?? []), a]);
    }
    return m;
  }, [actividades.data]);

  const alternar = (d: string) => setAbiertos((l) => (l.includes(d) ? l.filter((x) => x !== d) : [...l, d]));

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

  // El planeador abre en el último día desplegado; si no hay ninguno, en hoy (si cae en el viaje) o el primero.
  const diaPlaneador = abiertos[abiertos.length - 1] ?? (dias.includes(hoy) ? hoy : dias[0]);
  const error = fallaDePantalla(actividades) ? actividades.error.message : null;

  return (
    <View>
      <BotonAnimado
        titulo="Planeador IA"
        icono={Sparkles}
        variante="secundario"
        onPress={() => navigation.navigate('Viaje', { screen: 'ItinerarioIA', params: { viajeId: viaje.id, dia: diaPlaneador } })}
      />

      <View className="mt-3">
        {dias.map((d, i) => {
          const abierto = abiertos.includes(d);
          const delDia = porDia.get(d) ?? [];
          return (
            <Animated.View key={d} layout={LinearTransition.duration(200)} className={i === dias.length - 1 ? '' : 'border-b border-borde'}>
              <EncabezadoDia numero={i + 1} dia={d} total={delDia.length} abierto={abierto} esHoy={d === hoy} onPress={() => alternar(d)} />
              {abierto ? (
                <ContenidoDia
                  viaje={viaje}
                  miId={miId}
                  dia={d}
                  numero={i + 1}
                  delDia={delDia}
                  cargando={actividades.isPending}
                  error={error}
                  onReintentar={() => actividades.refetch()}
                  abrirNotas={abrirNotas}
                  confirmarEliminar={confirmarEliminar}
                />
              ) : null}
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}
