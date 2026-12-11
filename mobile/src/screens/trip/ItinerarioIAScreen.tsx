import { zodResolver } from '@hookform/resolvers/zod';
import { addDays, format, min as fechaMinima } from 'date-fns';
import { es } from 'date-fns/locale';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, FlatList, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BotonAnimado, CampoTexto, Encabezado, EstadoVacio, Fondo, PestanasAnimadas, Presionable, Skeleton, Texto, useCrearCuenta } from '../../components/ui';
import { Check, MapPin, RotateCcw, Sparkles } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useAgregarPropuestas, useProponerItinerario, useUsosIA } from '../../hooks/useIA';
import { useViaje } from '../../hooks/useViajes';
import type { PantallaViaje } from '../../navigation/tipos';
import { itinerarioIASchema, type ItinerarioIAForm } from '../../schemas/iaSchemas';
import { useAuthStore } from '../../store/authStore';
import { colores, TRAZO_ICONO } from '../../theme';
import type { ActividadPropuesta, InteresViaje, PropuestaItinerario, RitmoViaje } from '../../types/dtos';
import { fechaDesdeApi, fechaParaApi, pesos } from '../../utils/formato';

/** Se proponen como máximo 7 días por generación (igual que el backend). */
const MAX_DIAS = 7;

const INTERESES: { valor: InteresViaje; etiqueta: string }[] = [
  { valor: 'Comida', etiqueta: 'Comida' },
  { valor: 'Playa', etiqueta: 'Playa' },
  { valor: 'Cultura', etiqueta: 'Cultura' },
  { valor: 'Aventura', etiqueta: 'Aventura' },
  { valor: 'VidaNocturna', etiqueta: 'Vida nocturna' },
  { valor: 'Descanso', etiqueta: 'Descanso' },
];

const diaLargo = (fecha: string) => {
  const t = format(fechaDesdeApi(fecha), "EEEE d 'de' MMMM", { locale: es });
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const diaCorto = (fecha: string) => format(fechaDesdeApi(fecha), "d 'de' MMM", { locale: es });

/** Casilla de selección cuadrada, como la del equipaje. */
function Casilla({ marcada }: { marcada: boolean }) {
  return (
    <View className={`h-6 w-6 items-center justify-center rounded-md border ${marcada ? 'border-acento bg-acento' : 'border-texto-3'}`}>
      {marcada ? <Check size={16} color={colores.fondo} strokeWidth={2.5} /> : null}
    </View>
  );
}

function Chip({ elegido, etiqueta, onPress }: { elegido: boolean; etiqueta: string; onPress: () => void }) {
  return (
    <Presionable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: elegido }}
      accessibilityLabel={etiqueta}
      className={`rounded-full border px-3 py-1.5 ${elegido ? 'border-acento bg-acento/10' : 'border-borde'}`}
    >
      <Texto className={elegido ? 'text-acento' : ''}>{etiqueta}</Texto>
    </Presionable>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <View className="flex-row justify-between gap-4 py-1.5">
      <Texto variante="secundario">{etiqueta}</Texto>
      <Texto className="flex-1 text-right" numberOfLines={1}>
        {valor}
      </Texto>
    </View>
  );
}

type Fila = { tipo: 'dia'; clave: string; fecha: string } | { tipo: 'actividad'; clave: string; a: ActividadPropuesta };

/**
 * Itinerario con IA (RF-23): el usuario elige intereses y ritmo, la IA (desde el backend) propone
 * actividades por día y el usuario marca cuáles agregar. Nada se guarda hasta que confirma.
 */
export function ItinerarioIAScreen({ navigation, route }: PantallaViaje<'ItinerarioIA'>) {
  const { viajeId, dia } = route.params;
  const { bottom } = useSafeAreaInsets();
  const invitado = useAuthStore((s) => s.soloLectura);
  const crearCuenta = useCrearCuenta();
  const viaje = useViaje(viajeId);
  const usos = useUsosIA(!invitado);
  const proponer = useProponerItinerario(viajeId);
  const agregar = useAgregarPropuestas(viajeId);
  const [propuesta, setPropuesta] = useState<PropuestaItinerario | null>(null);
  const [elegidas, setElegidas] = useState<Set<string>>(new Set());
  const [avance, setAvance] = useState(0);

  const { control, handleSubmit, watch, formState: { errors, submitCount } } = useForm<ItinerarioIAForm>({
    resolver: zodResolver(itinerarioIASchema),
    defaultValues: { intereses: [], ritmo: 'Normal', comentario: '' },
  });
  const comentario = watch('comentario');

  // Días a planear: el viaje completo si dura 7 días o menos; si no, 7 días desde el día abierto.
  const rango = useMemo(() => {
    const v = viaje.data;
    if (!v) return null;
    const inicio = fechaDesdeApi(v.fechaInicio);
    const fin = fechaDesdeApi(v.fechaFin);
    const elegido = dia ? fechaDesdeApi(dia) : inicio;
    const desde = addDays(inicio, MAX_DIAS - 1) >= fin || elegido < inicio || elegido > fin ? inicio : elegido;
    return { desde: fechaParaApi(desde), hasta: fechaParaApi(fechaMinima([fin, addDays(desde, MAX_DIAS - 1)])) };
  }, [viaje.data, dia]);

  const filas = useMemo<Fila[]>(
    () =>
      (propuesta?.dias ?? []).flatMap((d) => [
        { tipo: 'dia' as const, clave: d.fecha, fecha: d.fecha },
        ...d.actividades.map((a, i) => ({ tipo: 'actividad' as const, clave: `${d.fecha}-${i}`, a })),
      ]),
    [propuesta],
  );
  const claves = filas.filter((f) => f.tipo === 'actividad').map((f) => f.clave);

  const generar = handleSubmit((d) => {
    if (!rango) return;
    haptica.seleccion();
    proponer.mutate(
      { intereses: d.intereses, ritmo: d.ritmo, comentario: d.comentario.trim() || null, desde: rango.desde },
      {
        onSuccess: (p) => {
          haptica.exito();
          setPropuesta(p);
          // Todas marcadas al inicio: el usuario quita las que no quiere.
          setElegidas(new Set(p.dias.flatMap((x) => x.actividades.map((_, i) => `${x.fecha}-${i}`))));
        },
        onError: () => haptica.error(),
      },
    );
  });

  const alternar = (clave: string) => {
    haptica.seleccion();
    setElegidas((s) => {
      const n = new Set(s);
      if (n.has(clave)) n.delete(clave);
      else n.add(clave);
      return n;
    });
  };

  const confirmar = () => {
    const lista = filas.filter((f): f is Extract<Fila, { tipo: 'actividad' }> => f.tipo === 'actividad' && elegidas.has(f.clave));
    if (lista.length === 0) return;
    setAvance(0);
    agregar.mutate(
      { actividades: lista.map((f) => f.a), alAvanzar: setAvance },
      {
        onSuccess: ({ agregadas, fallidas }) => {
          if (fallidas.length === 0) {
            haptica.exito();
            navigation.goBack();
            return;
          }
          haptica.aviso();
          // Se quedan marcadas solo las que no se pudieron agregar, para reintentar.
          const pendientes = new Set(lista.filter((f) => fallidas.some((x) => x.actividad === f.a)).map((f) => f.clave));
          setElegidas(pendientes);
          Alert.alert(
            agregadas > 0 ? `Se agregaron ${agregadas} actividades` : 'No se agregaron las actividades',
            `${fallidas.length} no se pudieron agregar: ${fallidas[0].error}`,
          );
        },
      },
    );
  };

  const cerrar = () => {
    if (!propuesta || agregar.isPending) return navigation.goBack();
    Alert.alert('Descartar la propuesta', 'No se agregará ninguna actividad. La propuesta ya contó como uno de tus usos de hoy.', [
      { text: 'Seguir revisando', style: 'cancel' },
      { text: 'Descartar', style: 'destructive', onPress: () => navigation.goBack() },
    ]);
  };

  // ---------- Demo de solo lectura: no gasta saldo de la IA ----------
  if (invitado) {
    return (
      <Fondo>
        <Encabezado titulo="" tipoAtras="cerrar" onAtras={() => navigation.goBack()} />
        <View className="flex-1 justify-center px-5 pb-20">
          <EstadoVacio
            icono={Sparkles}
            titulo="La IA no está disponible en la demo"
            descripcion="Crea tu cuenta gratis y la IA te propondrá un itinerario para tu viaje, día por día."
            accion={{ titulo: 'Crear mi cuenta', onPress: crearCuenta }}
          />
        </View>
      </Fondo>
    );
  }

  // ---------- Propuesta: elegir qué agregar ----------
  if (propuesta) {
    const total = elegidas.size;
    return (
      <Fondo>
        <Encabezado titulo="Propuesta" tipoAtras="cerrar" onAtras={cerrar} />
        <FlatList
          data={filas}
          keyExtractor={(f) => f.clave}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
          ListHeaderComponent={
            <Animated.View entering={FadeIn.duration(250)} className="mb-2">
              <View className="flex-row gap-3 rounded-xl border border-borde bg-superficie p-4">
                <Sparkles size={20} color={colores.acento} strokeWidth={TRAZO_ICONO} />
                <Texto className="flex-1">{propuesta.resumen}</Texto>
              </View>
              <View className="mt-4 flex-row items-center justify-between">
                <Texto variante="secundario">
                  {total} de {claves.length} elegidas
                </Texto>
                <Presionable
                  onPress={() => {
                    haptica.seleccion();
                    setElegidas(total === claves.length ? new Set() : new Set(claves));
                  }}
                  accessibilityRole="button"
                  className="py-1"
                >
                  <Texto className="text-acento">{total === claves.length ? 'Quitar todas' : 'Elegir todas'}</Texto>
                </Presionable>
              </View>
            </Animated.View>
          }
          renderItem={({ item: f }) =>
            f.tipo === 'dia' ? (
              <Texto variante="etiqueta" className="mb-1 mt-5 uppercase text-texto-2" accessibilityRole="header">
                {diaLargo(f.fecha)}
              </Texto>
            ) : (
              <Presionable
                onPress={() => alternar(f.clave)}
                disabled={agregar.isPending}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: elegidas.has(f.clave), disabled: agregar.isPending }}
                accessibilityLabel={`${f.a.horaInicio ? f.a.horaInicio.slice(0, 5) + ', ' : ''}${f.a.titulo}`}
                className="flex-row gap-3 border-b border-borde py-3"
              >
                <View className="pt-0.5">
                  <Casilla marcada={elegidas.has(f.clave)} />
                </View>
                <View className="min-w-0 flex-1">
                  <View className="flex-row items-baseline gap-2">
                    {f.a.horaInicio ? (
                      <Texto variante="secundario" className="text-acento">
                        {f.a.horaInicio.slice(0, 5)}
                      </Texto>
                    ) : null}
                    <Texto peso="medium" className="flex-1" numberOfLines={2}>
                      {f.a.titulo}
                    </Texto>
                  </View>
                  {f.a.descripcion ? (
                    <Texto variante="secundario" className="mt-0.5" numberOfLines={3}>
                      {f.a.descripcion}
                    </Texto>
                  ) : null}
                  <View className="mt-1 flex-row flex-wrap items-center gap-x-3 gap-y-1">
                    {f.a.lugar ? (
                      <View className="flex-row items-center gap-1">
                        <MapPin size={14} color={f.a.latitud != null ? colores.acento : colores.texto3} strokeWidth={TRAZO_ICONO} />
                        <Texto variante="secundario" numberOfLines={1}>
                          {f.a.lugar}
                        </Texto>
                      </View>
                    ) : null}
                    {f.a.costoEstimado != null ? (
                      <Texto variante="secundario">{f.a.costoEstimado === 0 ? 'Gratis' : `${pesos(f.a.costoEstimado)} por persona`}</Texto>
                    ) : null}
                  </View>
                </View>
              </Presionable>
            )
          }
          ListFooterComponent={
            <Texto variante="secundario" className="mt-4">
              Los costos son aproximados. Revisa horarios y precios antes de ir. El ícono de ubicación en color indica que la actividad aparecerá en el mapa.
            </Texto>
          }
        />
        <View className="gap-3 border-t border-borde bg-fondo px-5 pt-3" style={{ paddingBottom: Math.max(bottom, 12) }}>
          <BotonAnimado
            titulo={agregar.isPending ? `Agregando ${avance} de ${total}` : total === 1 ? 'Agregar 1 actividad' : `Agregar ${total} actividades`}
            icono={Check}
            onPress={confirmar}
            cargando={agregar.isPending}
            deshabilitado={total === 0}
          />
          <BotonAnimado
            titulo="Generar otra propuesta"
            icono={RotateCcw}
            variante="secundario"
            deshabilitado={agregar.isPending}
            onPress={() => {
              haptica.seleccion();
              setPropuesta(null);
            }}
          />
        </View>
      </Fondo>
    );
  }

  // ---------- Pedir la propuesta ----------
  const v = viaje.data;
  const u = usos.data;
  const sinUsos = u ? u.restantesItinerario === 0 : false;
  const noDisponible = u ? !u.disponible : false;

  return (
    <Fondo>
      <Encabezado titulo="Itinerario con IA" tipoAtras="cerrar" onAtras={() => navigation.goBack()} />
      {proponer.isPending ? (
        <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} className="flex-1 px-5 pt-2" accessibilityLiveRegion="polite">
          <View className="flex-row items-center gap-3">
            <Sparkles size={20} color={colores.acento} strokeWidth={TRAZO_ICONO} />
            <Texto variante="subtitulo" className="flex-1">
              Armando tu itinerario
            </Texto>
          </View>
          <Texto variante="secundario" className="mt-2">
            La IA está proponiendo actividades y buscando su ubicación en el mapa. Puede tardar hasta un minuto.
          </Texto>
          <View className="mt-6 gap-3">
            <Skeleton alto={18} ancho="40%" redondeo={6} />
            <Skeleton alto={64} redondeo={12} />
            <Skeleton alto={64} redondeo={12} />
            <Skeleton alto={18} ancho="40%" redondeo={6} />
            <Skeleton alto={64} redondeo={12} />
          </View>
        </Animated.View>
      ) : (
        <KeyboardAwareScrollView bottomOffset={32} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(bottom, 16) + 8 }} keyboardShouldPersistTaps="handled">
          <View className="rounded-xl border border-borde bg-superficie px-4 py-2">
            {v && rango ? (
              <>
                <Dato etiqueta="Destino" valor={v.destino} />
                <Dato etiqueta="Días a planear" valor={rango.desde === rango.hasta ? diaCorto(rango.desde) : `${diaCorto(rango.desde)} al ${diaCorto(rango.hasta)}`} />
                <Dato etiqueta="Personas" valor={String(v.tipo === 'Grupal' ? v.miembros.length : 1)} />
                <Dato etiqueta="Presupuesto por persona" valor={v.presupuestoPorPersona != null ? pesos(v.presupuestoPorPersona) : 'Sin definir'} />
              </>
            ) : (
              <View className="gap-2 py-2">
                <Skeleton alto={16} redondeo={6} />
                <Skeleton alto={16} redondeo={6} />
              </View>
            )}
          </View>

          <Texto variante="etiqueta" className="mb-2 mt-6">
            Intereses (opcional)
          </Texto>
          <Controller
            control={control}
            name="intereses"
            render={({ field }) => (
              <View className="flex-row flex-wrap gap-2">
                {INTERESES.map((i) => {
                  const elegido = field.value.includes(i.valor);
                  return (
                    <Chip
                      key={i.valor}
                      etiqueta={i.etiqueta}
                      elegido={elegido}
                      onPress={() => {
                        haptica.seleccion();
                        field.onChange(elegido ? field.value.filter((x) => x !== i.valor) : [...field.value, i.valor]);
                      }}
                    />
                  );
                })}
              </View>
            )}
          />

          <Texto variante="etiqueta" className="mb-2 mt-6">
            Ritmo
          </Texto>
          <Controller
            control={control}
            name="ritmo"
            render={({ field }) => (
              <PestanasAnimadas<RitmoViaje>
                opciones={[
                  { valor: 'Tranquilo', etiqueta: 'Tranquilo' },
                  { valor: 'Normal', etiqueta: 'Normal' },
                  { valor: 'Intenso', etiqueta: 'Intenso' },
                ]}
                valor={field.value}
                onCambiar={field.onChange}
              />
            )}
          />

          <View className="mt-6">
            <Controller
              control={control}
              name="comentario"
              render={({ field }) => (
                <CampoTexto
                  etiqueta="Algo más (opcional)"
                  placeholder="Ej.: vamos con niños, sin mariscos, queremos ver el atardecer"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.comentario?.message}
                  sacudir={submitCount}
                  maxLength={200}
                  multiline
                />
              )}
            />
            <Texto variante="secundario" className="mt-1 text-right">
              {comentario.length}/200
            </Texto>
          </View>

          {proponer.isError ? (
            <Texto variante="secundario" className="mt-4 text-peligro" accessibilityLiveRegion="polite">
              {proponer.error.message}
            </Texto>
          ) : null}
          <Texto variante="secundario" className="mt-4 text-center">
            {noDisponible
              ? 'La IA no está configurada en el servidor por ahora.'
              : u
                ? sinUsos
                  ? `Ya usaste tus ${u.limiteDiario} propuestas de hoy. Vuelve mañana.`
                  : `Te quedan ${u.restantesItinerario} de ${u.limiteDiario} propuestas hoy. Nada se guarda hasta que elijas.`
                : ' '}
          </Texto>
          <BotonAnimado titulo="Generar propuesta" icono={Sparkles} onPress={generar} deshabilitado={!rango || noDisponible || sinUsos} className="mt-3" />
        </KeyboardAwareScrollView>
      )}
    </Fondo>
  );
}
