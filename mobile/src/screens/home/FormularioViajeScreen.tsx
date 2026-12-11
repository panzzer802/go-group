import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { MapPin, Pencil, User, Users, Wallet } from '../../components/ui/iconos';
import { useEffect, useState } from 'react';
import { Controller, useForm, type FieldPath } from 'react-hook-form';
import { KeyboardAvoidingView, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Animated, {
  FadeInLeft,
  FadeInRight,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AvisoError,
  BotonAnimado,
  CalendarioRango,
  Contador,
  CampoTexto,
  Encabezado,
  Fondo,
  PestanasAnimadas,
  Plegable,
  Skeleton,
  Texto,
  type OpcionPestana,
} from '../../components/ui';
import { haptica } from '../../hooks/haptica';
import { useCrearViaje, useEditarViaje, useViaje } from '../../hooks/useViajes';
import type { PantallaRaiz } from '../../navigation/tipos';
import { MAX_DIAS_VIAJE, viajeSchema, type ViajeForm } from '../../schemas/viajeSchemas';
import { colores, curvas } from '../../theme';
import type { TipoViaje } from '../../types/dtos';
import { duracionDias, fechaDesdeApi, fechaLarga, fechaParaApi, pesos } from '../../utils/formato';

const PASOS: { titulo: string; subtitulo: string; campos: FieldPath<ViajeForm>[] }[] = [
  { titulo: 'Lo básico', subtitulo: '¿Cómo se llama y a dónde van?', campos: ['nombre', 'destino', 'tipo', 'personas'] },
  { titulo: 'Las fechas', subtitulo: '¿Cuándo salen y cuándo regresan?', campos: ['fechaInicio', 'fechaFin'] },
  { titulo: 'El presupuesto', subtitulo: 'Un objetivo por persona (opcional).', campos: ['presupuesto'] },
];

const OPCIONES_TIPO: OpcionPestana<TipoViaje>[] = [
  { valor: 'Individual', etiqueta: 'Individual', icono: User },
  { valor: 'Grupal', etiqueta: 'Grupal', icono: Users },
];

/**
 * Barra de progreso de los pasos. Anima scaleX (desde la izquierda) en lugar de width:
 * así no se recalcula el layout en cada cuadro.
 */
function ProgresoPasos({ paso }: { paso: number }) {
  const progreso = useSharedValue((paso + 1) / PASOS.length);
  useEffect(() => {
    progreso.value = withTiming((paso + 1) / PASOS.length, curvas.salida);
  }, [paso, progreso]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scaleX: progreso.value }] }));
  return (
    <View className="h-1 overflow-hidden rounded-full bg-borde">
      <Animated.View className="h-full w-full" style={[{ backgroundColor: colores.acento }, { transformOrigin: 'left' }, estilo]} />
    </View>
  );
}

/** Fila "etiqueta → valor" del resumen del último paso. */
function FilaResumen({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <View className="flex-row justify-between gap-4 py-2">
      <Texto variante="secundario">{etiqueta}</Texto>
      <Texto className="flex-1 text-right capitalize" numberOfLines={2}>
        {valor}
      </Texto>
    </View>
  );
}

/**
 * Crear o editar un viaje en 3 pasos. Cada paso entra con un desvanecimiento y un pequeño
 * desplazamiento lateral (hacia la izquierda al avanzar, hacia la derecha al regresar).
 * KeyboardAvoidingView (keyboard-controller) deja los botones arriba del teclado y el scroll
 * sigue al campo enfocado. Los botones quedan siempre
 * arriba del teclado (Android usa edge-to-edge y la ventana ya no se encoge sola).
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
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<ViajeForm>({
    resolver: zodResolver(viajeSchema),
    defaultValues: { nombre: '', destino: '', tipo: 'Grupal', personas: 2, presupuesto: '' },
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
      personas: datosExistentes.numeroPersonas ?? 1,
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
        numeroPersonas: d.tipo === 'Grupal' ? d.personas : 1,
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

  const entradaPaso = (direccion === 1 ? FadeInRight : FadeInLeft).duration(250);
  const ultimoPaso = paso === PASOS.length - 1;
  const presupuestoValido = valores.presupuesto && !errors.presupuesto;

  return (
    <Fondo bordes={['top']}>
      <Encabezado titulo={esEdicion ? 'Editar viaje' : 'Nuevo viaje'} tipoAtras="cerrar" onAtras={() => navigation.goBack()} />

      <View className="gap-2 px-5 pb-2">
        <ProgresoPasos paso={paso} />
        <Texto variante="secundario">
          Paso {paso + 1} de {PASOS.length}
        </Texto>
      </View>

      {esEdicion && existente.isPending ? (
        <View className="gap-4 px-5 pt-4">
          <Skeleton alto={28} ancho="60%" />
          <Skeleton alto={48} />
          <Skeleton alto={48} />
        </View>
      ) : (
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          <KeyboardAwareScrollView bottomOffset={32} contentContainerClassName="px-5 pb-6 pt-4" keyboardShouldPersistTaps="handled" className="flex-1">
            <Animated.View key={paso} entering={entradaPaso} exiting={FadeOut.duration(120)} className="gap-5">
              <View>
                <Texto variante="titulo">{PASOS[paso].titulo}</Texto>
                <Texto variante="secundario" className="mt-1">
                  {paso === 2 && valores.tipo === 'Individual' ? 'Lo que piensas gastar (opcional).' : PASOS[paso].subtitulo}
                </Texto>
              </View>

              {paso === 0 && (
                <>
                  <Controller
                    control={control}
                    name="nombre"
                    render={({ field }) => (
                      <CampoTexto
                        etiqueta="Nombre del viaje"
                        value={field.value}
                        onChangeText={field.onChange}
                        onBlur={field.onBlur}
                        error={errors.nombre?.message}
                        sacudir={intentos}
                        maxLength={80}
                        icono={Pencil}
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="destino"
                    render={({ field }) => (
                      <CampoTexto
                        etiqueta="Destino"
                        value={field.value}
                        onChangeText={field.onChange}
                        onBlur={field.onBlur}
                        error={errors.destino?.message}
                        sacudir={intentos}
                        maxLength={120}
                        icono={MapPin}
                      />
                    )}
                  />
                  <View className="gap-2">
                    <Texto variante="etiqueta">Tipo de viaje</Texto>
                    <Controller
                      control={control}
                      name="tipo"
                      render={({ field }) => (
                        <PestanasAnimadas opciones={OPCIONES_TIPO} valor={field.value} onCambiar={field.onChange} deshabilitado={esEdicion} />
                      )}
                    />
                    {valores.tipo === 'Grupal' ? (
                      <Controller
                        control={control}
                        name="personas"
                        render={({ field }) => (
                          <Contador etiqueta="¿Cuántas personas van?" ayuda="Para calcular el presupuesto total." valor={field.value} onCambiar={field.onChange} minimo={1} maximo={8} icono={Users} />
                        )}
                      />
                    ) : null}
                    <Texto variante="secundario">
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
                  <View className="flex-row gap-3">
                    <View className="flex-1 rounded-xl border border-borde bg-superficie px-3 py-2">
                      <Texto variante="etiqueta">Salida</Texto>
                      <Texto peso="semibold" className="mt-0.5 capitalize" numberOfLines={1}>
                        {valores.fechaInicio ? format(valores.fechaInicio, 'EEE d MMM', { locale: es }) : '—'}
                      </Texto>
                    </View>
                    <View className={`flex-1 rounded-xl border bg-superficie px-3 py-2 ${valores.fechaInicio && !valores.fechaFin ? 'border-acento' : 'border-borde'}`}>
                      <Texto variante="etiqueta">Regreso</Texto>
                      <Texto peso="semibold" className="mt-0.5 capitalize" numberOfLines={1}>
                        {valores.fechaFin ? format(valores.fechaFin, 'EEE d MMM', { locale: es }) : '—'}
                      </Texto>
                    </View>
                  </View>
                  <CalendarioRango
                    inicio={valores.fechaInicio}
                    fin={valores.fechaFin}
                    maxDias={MAX_DIAS_VIAJE}
                    onCambiar={(ini, fin) => {
                      setValue('fechaInicio', ini as Date);
                      setValue('fechaFin', fin as Date);
                      if (fin) void trigger(['fechaInicio', 'fechaFin']);
                      else clearErrors(['fechaInicio', 'fechaFin']);
                    }}
                    error={errors.fechaInicio?.message ?? errors.fechaFin?.message}
                    sacudir={intentos}
                  />
                  <Texto variante="secundario" className={errors.fechaInicio || errors.fechaFin ? 'text-peligro' : ''}>
                    {errors.fechaInicio?.message ??
                      errors.fechaFin?.message ??
                      (valores.fechaInicio && valores.fechaFin
                        ? `${duracionDias(fechaParaApi(valores.fechaInicio), fechaParaApi(valores.fechaFin))} días de viaje`
                        : valores.fechaInicio
                          ? 'Ahora toca el día de regreso.'
                          : 'Toca el día de salida y después el de regreso.')}
                  </Texto>
                </>
              )}

              {paso === 2 && (
                <>
                  <Controller
                    control={control}
                    name="presupuesto"
                    render={({ field }) => (
                      <CampoTexto
                        etiqueta={valores.tipo === 'Grupal' ? 'Presupuesto por persona (MXN)' : 'Presupuesto (MXN)'}
                        keyboardType="decimal-pad"
                        value={field.value}
                        onChangeText={(t) => field.onChange(t.replace(',', '.'))}
                        onBlur={field.onBlur}
                        error={errors.presupuesto?.message}
                        sacudir={intentos}
                        icono={Wallet}
                      />
                    )}
                  />
                  {valores.tipo === 'Grupal' && presupuestoValido ? (
                    <Texto variante="secundario">
                      {pesos(Number(valores.presupuesto))} por persona × {valores.personas} {valores.personas === 1 ? 'persona' : 'personas'} ={' '}
                      <Texto peso="semibold">{pesos(Number(valores.presupuesto) * valores.personas)}</Texto>
                    </Texto>
                  ) : null}
                  <Plegable titulo="Resumen" detalle={valores.nombre || undefined}>
                    <FilaResumen etiqueta="Destino" valor={valores.destino || '—'} />
                    <FilaResumen etiqueta="Salida" valor={valores.fechaInicio ? fechaLarga(valores.fechaInicio) : '—'} />
                    <FilaResumen etiqueta="Regreso" valor={valores.fechaFin ? fechaLarga(valores.fechaFin) : '—'} />
                    <FilaResumen etiqueta="Tipo" valor={valores.tipo === 'Grupal' ? 'Grupal' : 'Individual'} />
                    {valores.tipo === 'Grupal' ? <FilaResumen etiqueta="Personas" valor={String(valores.personas)} /> : null}
                    <FilaResumen
                      etiqueta={valores.tipo === 'Grupal' ? 'Por persona' : 'Presupuesto'}
                      valor={presupuestoValido ? pesos(Number(valores.presupuesto)) : 'Sin presupuesto'}
                    />
                    {valores.tipo === 'Grupal' && presupuestoValido ? (
                      <FilaResumen etiqueta="Total del grupo" valor={`${pesos(Number(valores.presupuesto))} × ${valores.personas} = ${pesos(Number(valores.presupuesto) * valores.personas)}`} />
                    ) : null}
                  </Plegable>
                  <AvisoError mensaje={errorApi} sacudir={intentos} />
                </>
              )}
            </Animated.View>
          </KeyboardAwareScrollView>

          <View className="flex-row gap-3 border-t border-borde px-5 pt-3" style={{ paddingBottom: Math.max(bottom, 12) }}>
            {paso > 0 ? (
              <View className="flex-1">
                <BotonAnimado titulo="Atrás" variante="secundario" onPress={() => irA(paso - 1)} deshabilitado={guardando} />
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
