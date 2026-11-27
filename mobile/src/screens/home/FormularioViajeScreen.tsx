import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { Controller, useForm, type FieldPath } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import Animated, {
  SlideInLeft,
  SlideInRight,
  SlideOutLeft,
  SlideOutRight,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AvisoError,
  BotonAnimado,
  CampoFecha,
  CampoTexto,
  Encabezado,
  Fondo,
  PestanasAnimadas,
  Skeleton,
  Texto,
} from '../../components/ui';
import { haptica } from '../../hooks/haptica';
import { useCrearViaje, useEditarViaje, useViaje } from '../../hooks/useViajes';
import type { PantallaRaiz } from '../../navigation/tipos';
import { viajeSchema, type ViajeForm } from '../../schemas/viajeSchemas';
import { resortes } from '../../theme';
import type { TipoViaje } from '../../types/dtos';
import { duracionDias, emojiDestino, fechaDesdeApi, fechaLarga, fechaParaApi, pesos } from '../../utils/formato';

const PASOS: { titulo: string; subtitulo: string; campos: FieldPath<ViajeForm>[] }[] = [
  { titulo: 'Lo básico', subtitulo: '¿Cómo se llama y a dónde van?', campos: ['nombre', 'destino', 'tipo'] },
  { titulo: 'Las fechas', subtitulo: '¿Cuándo salen y cuándo regresan?', campos: ['fechaInicio', 'fechaFin'] },
  { titulo: 'El presupuesto', subtitulo: 'Un objetivo por persona (opcional).', campos: ['presupuesto'] },
];

const OPCIONES_TIPO = [
  { valor: 'Individual' as TipoViaje, etiqueta: 'Individual', icono: '🧍' },
  { valor: 'Grupal' as TipoViaje, etiqueta: 'Grupal', icono: '👥' },
];

/** Barra de progreso de los pasos: el ancho se anima con resorte. */
function ProgresoPasos({ paso }: { paso: number }) {
  const [ancho, setAncho] = useState(0);
  const progreso = useSharedValue(0);
  useEffect(() => {
    progreso.value = withSpring((paso + 1) / PASOS.length, resortes.indicador);
  }, [paso, progreso]);
  const estilo = useAnimatedStyle(() => ({ width: progreso.value * ancho }));
  return (
    <View className="h-1.5 overflow-hidden rounded-full bg-white/10" onLayout={(e) => setAncho(e.nativeEvent.layout.width)}>
      <Animated.View style={[{ height: '100%', borderRadius: 999, backgroundColor: '#fb923c' }, estilo]} />
    </View>
  );
}

/**
 * Crear o editar un viaje en 3 pasos. Cada paso entra deslizándose desde la derecha
 * (o desde la izquierda al regresar) con animaciones de entrada/salida de Reanimated.
 */
export function FormularioViajeScreen({ navigation, route }: PantallaRaiz<'FormularioViaje'>) {
  const idEditar = route.params?.id;
  const esEdicion = idEditar !== undefined;
  const existente = useViaje(idEditar ?? 0, esEdicion);
  const crear = useCrearViaje();
  const editar = useEditarViaje(idEditar ?? 0);
  const { bottom } = useSafeAreaInsets();

  const [paso, setPaso] = useState(0);
  const [direccion, setDireccion] = useState<1 | -1>(1);
  const [intentos, setIntentos] = useState(0);
  const [errorApi, setErrorApi] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    trigger,
    watch,
    reset,
    formState: { errors },
  } = useForm<ViajeForm>({
    resolver: zodResolver(viajeSchema),
    defaultValues: { nombre: '', destino: '', tipo: 'Grupal', presupuesto: '' },
  });

  // En modo edición, se llenan los campos con los datos del viaje.
  const datosExistentes = existente.data;
  useEffect(() => {
    if (!esEdicion || !datosExistentes) return;
    reset({
      nombre: datosExistentes.nombre,
      destino: datosExistentes.destino,
      tipo: datosExistentes.tipo,
      fechaInicio: fechaDesdeApi(datosExistentes.fechaInicio),
      fechaFin: fechaDesdeApi(datosExistentes.fechaFin),
      presupuesto: datosExistentes.presupuestoPorPersona?.toString() ?? '',
    });
  }, [esEdicion, datosExistentes, reset]);

  const valores = watch();
  const guardando = crear.isPending || editar.isPending;

  const irA = async (siguiente: number) => {
    if (siguiente > paso) {
      const valido = await trigger(PASOS[paso].campos);
      if (!valido) {
        haptica.error();
        setIntentos((n) => n + 1);
        return;
      }
    }
    haptica.seleccion();
    setDireccion(siguiente > paso ? 1 : -1);
    setPaso(siguiente);
  };

  const guardar = handleSubmit(
    (d) => {
      setErrorApi(null);
      const base = {
        nombre: d.nombre.trim(),
        destino: d.destino.trim(),
        fechaInicio: fechaParaApi(d.fechaInicio),
        fechaFin: fechaParaApi(d.fechaFin),
        presupuestoPorPersona: d.presupuesto === '' ? null : Number(d.presupuesto),
      };
      const alFallar = (e: Error) => {
        haptica.error();
        setErrorApi(e.message);
        setIntentos((n) => n + 1);
      };
      if (esEdicion) {
        editar.mutate(base, {
          onSuccess: () => {
            haptica.exito();
            navigation.goBack();
          },
          onError: alFallar,
        });
      } else {
        crear.mutate(
          { ...base, tipo: d.tipo },
          {
            onSuccess: (viaje) => {
              haptica.exito();
              navigation.replace('Viaje', { screen: 'DetalleViaje', params: { id: viaje.id } });
            },
            onError: alFallar,
          },
        );
      }
    },
    () => {
      haptica.error();
      setIntentos((n) => n + 1);
    },
  );

  const entrada = direccion === 1 ? SlideInRight : SlideInLeft;
  const salida = direccion === 1 ? SlideOutLeft : SlideOutRight;
  const ultimoPaso = paso === PASOS.length - 1;

  return (
    <Fondo bordes={['top']}>
      <Encabezado titulo={esEdicion ? 'Editar viaje' : 'Nuevo viaje'} iconoAtras="✕" onAtras={() => navigation.goBack()} />

      <View className="gap-3 px-6 pb-2">
        <ProgresoPasos paso={paso} />
        <Texto className="text-xs text-white/50">
          Paso {paso + 1} de {PASOS.length}
        </Texto>
      </View>

      {esEdicion && existente.isPending ? (
        <View className="gap-4 px-6 pt-4">
          <Skeleton alto={28} ancho="60%" />
          <Skeleton alto={56} />
          <Skeleton alto={56} />
        </View>
      ) : (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
          <ScrollView contentContainerClassName="px-6 pb-6 pt-2" keyboardShouldPersistTaps="handled" className="flex-1">
            <Animated.View key={paso} entering={entrada.springify().damping(22).stiffness(220)} exiting={salida.duration(200)} className="gap-5">
              <View>
                <Texto peso="extrabold" className="text-2xl">
                  {PASOS[paso].titulo}
                </Texto>
                <Texto className="mt-1 text-sm text-white/60">{PASOS[paso].subtitulo}</Texto>
              </View>

              {paso === 0 && (
                <>
                  <Controller
                    control={control}
                    name="nombre"
                    render={({ field }) => (
                      <CampoTexto
                        etiqueta="Nombre del viaje"
                        placeholder="Ej. Mazatlán con la banda"
                        value={field.value}
                        onChangeText={field.onChange}
                        onBlur={field.onBlur}
                        error={errors.nombre?.message}
                        sacudir={intentos}
                        maxLength={80}
                        icono={<Texto>✏️</Texto>}
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="destino"
                    render={({ field }) => (
                      <CampoTexto
                        etiqueta="Destino"
                        placeholder="Ej. Mazatlán, Sinaloa"
                        value={field.value}
                        onChangeText={field.onChange}
                        onBlur={field.onBlur}
                        error={errors.destino?.message}
                        sacudir={intentos}
                        maxLength={120}
                        icono={<Texto>{field.value ? emojiDestino(field.value) : '📍'}</Texto>}
                      />
                    )}
                  />
                  <View className="gap-2">
                    <Texto peso="semibold" className="ml-1 text-xs uppercase tracking-wider text-white/60">
                      Tipo de viaje
                    </Texto>
                    <Controller
                      control={control}
                      name="tipo"
                      render={({ field }) => (
                        <PestanasAnimadas opciones={OPCIONES_TIPO} valor={field.value} onCambiar={field.onChange} deshabilitado={esEdicion} />
                      )}
                    />
                    <Texto className="ml-1 text-xs text-white/50">
                      {esEdicion
                        ? 'El tipo de viaje no se puede cambiar después de crearlo.'
                        : valores.tipo === 'Grupal'
                          ? 'De 2 a 8 personas. Se genera un código para invitar a tus amigos.'
                          : 'Solo tú: itinerario, notas y gastos personales.'}
                    </Texto>
                  </View>
                </>
              )}

              {paso === 1 && (
                <>
                  <Controller
                    control={control}
                    name="fechaInicio"
                    render={({ field }) => (
                      <CampoFecha etiqueta="Salida" valor={field.value} onCambiar={field.onChange} error={errors.fechaInicio?.message} sacudir={intentos} />
                    )}
                  />
                  <Controller
                    control={control}
                    name="fechaFin"
                    render={({ field }) => (
                      <CampoFecha
                        etiqueta="Regreso"
                        valor={field.value}
                        minimo={valores.fechaInicio}
                        onCambiar={field.onChange}
                        error={errors.fechaFin?.message}
                        sacudir={intentos}
                      />
                    )}
                  />
                  {valores.fechaInicio && valores.fechaFin && valores.fechaFin >= valores.fechaInicio ? (
                    <Texto className="ml-1 text-sm text-amber-200">
                      🗓️ {duracionDias(fechaParaApi(valores.fechaInicio), fechaParaApi(valores.fechaFin))} días de viaje
                    </Texto>
                  ) : null}
                </>
              )}

              {paso === 2 && (
                <>
                  <Controller
                    control={control}
                    name="presupuesto"
                    render={({ field }) => (
                      <CampoTexto
                        etiqueta="Presupuesto por persona (MXN)"
                        placeholder="Ej. 3500"
                        keyboardType="decimal-pad"
                        value={field.value}
                        onChangeText={(t) => field.onChange(t.replace(',', '.'))}
                        onBlur={field.onBlur}
                        error={errors.presupuesto?.message}
                        sacudir={intentos}
                        icono={<Texto>💰</Texto>}
                      />
                    )}
                  />
                  <View className="gap-2 rounded-3xl border border-white/15 bg-white/10 p-4">
                    <Texto peso="semibold" className="text-xs uppercase tracking-wider text-white/50">
                      Resumen
                    </Texto>
                    <Texto peso="bold" className="text-lg">
                      {emojiDestino(valores.destino ?? '')} {valores.nombre || 'Sin nombre'}
                    </Texto>
                    <Texto className="text-sm text-white/70">📍 {valores.destino || '—'}</Texto>
                    <Texto className="text-sm capitalize text-white/70">
                      🗓️ {valores.fechaInicio ? fechaLarga(valores.fechaInicio) : '—'} → {valores.fechaFin ? fechaLarga(valores.fechaFin) : '—'}
                    </Texto>
                    <Texto className="text-sm text-white/70">
                      {valores.tipo === 'Grupal' ? '👥 Grupal' : '🧍 Individual'} ·{' '}
                      {valores.presupuesto && !errors.presupuesto ? `${pesos(Number(valores.presupuesto))} por persona` : 'Sin presupuesto'}
                    </Texto>
                  </View>
                  <AvisoError mensaje={errorApi} sacudir={intentos} />
                </>
              )}
            </Animated.View>
          </ScrollView>

          <View className="flex-row gap-3 px-6 pt-3" style={{ paddingBottom: Math.max(bottom, 16) }}>
            {paso > 0 ? (
              <View className="flex-1">
                <BotonAnimado titulo="Atrás" variante="vidrio" onPress={() => irA(paso - 1)} deshabilitado={guardando} />
              </View>
            ) : null}
            <View className="flex-[2]">
              {ultimoPaso ? (
                <BotonAnimado titulo={esEdicion ? 'Guardar cambios' : 'Crear viaje'} onPress={guardar} cargando={guardando} />
              ) : (
                <BotonAnimado titulo="Siguiente" onPress={() => irA(paso + 1)} />
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
      )}
    </Fondo>
  );
}
