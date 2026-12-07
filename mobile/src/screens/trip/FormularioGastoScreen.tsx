import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';

import { iconoCategoria } from '../../components/trip/categorias';
import { AvisoError, Avatar, BotonAnimado, CampoTexto, Encabezado, EstadoVacio, Fondo, Presionable, Skeleton, Texto } from '../../components/ui';
import { Banknote, Check, Coins, Lock } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useGasto, useGuardarGasto } from '../../hooks/useGastos';
import { useViaje } from '../../hooks/useViajes';
import type { PantallaViaje } from '../../navigation/tipos';
import { CATEGORIAS, gastoSchema, montoANumero, type GastoForm } from '../../schemas/gastoSchemas';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { colores, TRAZO_ICONO } from '../../theme';
import type { Miembro } from '../../types/dtos';
import { dividirEnPartesIguales } from '../../utils/dinero';
import { fallaDePantalla } from '../../utils/errores';
import { pesos } from '../../utils/formato';

/** Chip seleccionable (categoría o quién pagó). Solo cambia el borde: sin animaciones decorativas. */
function Chip({ activo, onPress, etiqueta, children }: { activo: boolean; onPress: () => void; etiqueta: string; children: ReactNode }) {
  return (
    <Presionable
      onPress={() => {
        haptica.seleccion();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityState={{ selected: activo }}
      accessibilityLabel={etiqueta}
      className={`flex-row items-center gap-2 rounded-xl border px-3 py-2 ${activo ? 'border-acento bg-acento/10' : 'border-borde'}`}
    >
      {children}
    </Presionable>
  );
}

/** Fila de participante con casilla y lo que le toca. */
function FilaParticipante({ miembro, elegido, monto, onCambiar }: { miembro: Miembro; elegido: boolean; monto: number | null; onCambiar: () => void }) {
  return (
    <Presionable
      onPress={() => {
        haptica.seleccion();
        onCambiar();
      }}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: elegido }}
      accessibilityLabel={`${miembro.nombre}${monto != null ? `, le toca ${pesos(monto)}` : ''}`}
      className="flex-row items-center gap-3 py-2.5"
    >
      <View
        className={`h-6 w-6 items-center justify-center rounded-md border ${elegido ? 'border-acento bg-acento-boton' : 'border-borde'}`}
      >
        {elegido ? <Check size={16} color={colores.sobreAcento} strokeWidth={2.25} /> : null}
      </View>
      <Avatar animal={miembro.avatarAnimal} fotoUrl={miembro.fotoUrl} accesorios={miembro.avatarAccesorios} tamano={32} />
      <Texto className="flex-1" numberOfLines={1}>
        {miembro.nombre}
      </Texto>
      <Texto variante="secundario" className={elegido ? 'text-texto' : 'text-texto-3'}>
        {monto != null ? pesos(monto) : '—'}
      </Texto>
    </Presionable>
  );
}

/**
 * Registrar o editar un gasto (CU-02) en una sola pantalla: concepto, monto, categoría, quién
 * pagó y entre quiénes se divide (por defecto, todos). Muestra cuánto le toca a cada uno antes
 * de guardar. En un viaje individual se ocultan "quién pagó" y "participantes" (RF-17).
 */
export function FormularioGastoScreen({ navigation, route }: PantallaViaje<'FormularioGasto'>) {
  const { viajeId, gastoId } = route.params;
  const esEdicion = gastoId !== undefined;
  const usuario = useAuthStore((s) => s.usuario);
  const viaje = useViaje(viajeId);
  const existente = useGasto(gastoId);
  const guardar = useGuardarGasto(viajeId);
  const [errorApi, setErrorApi] = useState<string | null>(null);
  const [intentos, setIntentos] = useState(0);

  // Al editar se incluye a quien ya salió del viaje pero está en el gasto, para poder corregirlo.
  const miembros = useMemo<Miembro[]>(() => {
    const actuales = viaje.data?.miembros ?? [];
    const g = existente.data;
    if (!g) return actuales;
    const enGasto = [{ usuarioId: g.pagadoPorId, nombre: g.pagadoPorNombre }, ...g.participantes];
    const salieron = new Map(enGasto.filter((p) => !actuales.some((m) => m.usuarioId === p.usuarioId)).map((p) => [p.usuarioId, p.nombre]));
    return [
      ...actuales,
      ...[...salieron].map(([usuarioId, nombre]): Miembro => ({
        usuarioId,
        nombre: `${nombre} (salió)`,
        avatarAnimal: null,
        fotoUrl: null,
        rolEnViaje: 'Participante',
        fechaUnion: '',
      })),
    ];
  }, [viaje.data, existente.data]);
  const grupal = viaje.data?.tipo === 'Grupal';

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<GastoForm>({
    resolver: zodResolver(gastoSchema),
    defaultValues: { concepto: '', monto: '', categoria: 'Comida', pagadoPorId: usuario?.id ?? 0, participantesIds: [] },
  });

  // Monto que regresa del convertidor (RF-21), ya en pesos.
  const montoConvertido = useAppStore((s) => s.montoConvertido);
  const usarMonto = useAppStore((s) => s.usarMonto);
  useEffect(() => {
    if (montoConvertido === null) return;
    setValue('monto', montoConvertido, { shouldValidate: true });
    usarMonto(null);
  }, [montoConvertido, setValue, usarMonto]);

  // Gasto nuevo: por defecto participan todos los integrantes (CU-02, paso 4).
  useEffect(() => {
    if (!esEdicion && miembros.length > 0) setValue('participantesIds', miembros.map((m) => m.usuarioId));
  }, [esEdicion, miembros, setValue]);

  // Edición: se llenan los campos con el gasto guardado.
  const gasto = existente.data;
  useEffect(() => {
    if (!gasto) return;
    reset({
      concepto: gasto.concepto,
      monto: String(gasto.monto),
      categoria: gasto.categoria,
      pagadoPorId: gasto.pagadoPorId,
      participantesIds: gasto.participantes.map((p) => p.usuarioId),
    });
  }, [gasto, reset]);

  const montoTexto = watch('monto');
  const participantesIds = watch('participantesIds');
  const elegidos = miembros.filter((m) => participantesIds.includes(m.usuarioId));
  const montoValido = !errors.monto && /^\d{1,8}([.,]\d{1,2})?$/.test(montoTexto.trim()) && montoANumero(montoTexto) > 0;
  const reparto = montoValido ? dividirEnPartesIguales(montoANumero(montoTexto), elegidos.length) : [];
  // Mismo orden que el backend (por id) para que los centavos sobrantes coincidan.
  const montoDe = (id: number): number | null => {
    const orden = elegidos.map((m) => m.usuarioId).sort((a, b) => a - b);
    const i = orden.indexOf(id);
    return i >= 0 && reparto.length ? reparto[i] : null;
  };

  const alternar = (id: number) => {
    const actual = participantesIds;
    setValue('participantesIds', actual.includes(id) ? actual.filter((x) => x !== id) : [...actual, id], { shouldValidate: intentos > 0 });
  };

  const enviar = handleSubmit(
    (d) => {
      setErrorApi(null);
      guardar.mutate(
        {
          id: gastoId,
          datos: {
            concepto: d.concepto.trim(),
            monto: montoANumero(d.monto),
            categoria: d.categoria,
            pagadoPorId: d.pagadoPorId,
            participantesIds: d.participantesIds,
          },
        },
        {
          onSuccess: () => {
            haptica.exito();
            navigation.goBack();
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

  const cargando = viaje.isPending || (esEdicion && existente.isPending);
  const fallo = fallaDePantalla(viaje) ? viaje.error : esEdicion && fallaDePantalla(existente) ? existente.error : null;
  const puedeEditar =
    !esEdicion || !gasto || viaje.data?.miRol === 'Organizador' || gasto.pagadoPorId === usuario?.id;

  return (
    <Fondo>
      <Encabezado titulo={esEdicion ? 'Editar gasto' : 'Nuevo gasto'} tipoAtras="cerrar" onAtras={() => navigation.goBack()} />

      {cargando ? (
        <View className="gap-4 px-5 pt-4" accessibilityLabel="Cargando el formulario">
          <Skeleton alto={48} />
          <Skeleton alto={48} />
          <Skeleton alto={40} ancho="80%" />
          <Skeleton alto={120} redondeo={12} />
        </View>
      ) : fallo ? (
        <View className="flex-1 justify-center px-5">
          <EstadoVacio icono={Lock} titulo="No se pudo abrir el gasto" descripcion={fallo.message} accion={{ titulo: 'Regresar', onPress: () => navigation.goBack() }} />
        </View>
      ) : !puedeEditar ? (
        <View className="flex-1 justify-center px-5">
          <EstadoVacio icono={Lock} titulo="Solo lectura" descripcion="Solo quien pagó o el organizador pueden editar este gasto." accion={{ titulo: 'Regresar', onPress: () => navigation.goBack() }} />
        </View>
      ) : (
        <KeyboardAvoidingView behavior="padding" className="flex-1">
          <ScrollView contentContainerClassName="gap-6 px-5 pb-8 pt-4" keyboardShouldPersistTaps="handled" className="flex-1">
            <AvisoError mensaje={errorApi} sacudir={intentos} />

            <Controller
              control={control}
              name="concepto"
              render={({ field }) => (
                <CampoTexto
                  etiqueta="Concepto"
                  placeholder="Ej. Cena en el malecón"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.concepto?.message}
                  sacudir={intentos}
                  maxLength={100}
                  autoFocus={!esEdicion}
                />
              )}
            />

            <Controller
              control={control}
              name="monto"
              render={({ field }) => (
                <CampoTexto
                  etiqueta="Monto (MXN)"
                  placeholder="0.00"
                  icono={Banknote}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.monto?.message}
                  sacudir={intentos}
                  keyboardType="decimal-pad"
                  maxLength={11}
                />
              )}
            />
            <Presionable
              onPress={() => navigation.navigate('Convertidor', { desdeGasto: true, monto: montoValido ? montoTexto.trim() : undefined })}
              accessibilityRole="button"
              accessibilityHint="Abre el convertidor y regresa con el monto en pesos"
              className="-mt-3 flex-row items-center gap-2 self-start"
            >
              <Coins size={16} color={colores.acento} strokeWidth={TRAZO_ICONO} />
              <Texto variante="secundario" className="text-acento">
                ¿Pagaste en otra moneda? Conviértela
              </Texto>
            </Presionable>

            <View>
              <Texto variante="etiqueta" className="mb-2">
                Categoría
              </Texto>
              <Controller
                control={control}
                name="categoria"
                render={({ field }) => (
                  <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup">
                    {CATEGORIAS.map((c) => {
                      const Icono = iconoCategoria[c];
                      const activo = field.value === c;
                      return (
                        <Chip key={c} activo={activo} onPress={() => field.onChange(c)} etiqueta={c}>
                          <Icono size={16} color={activo ? colores.acento : colores.texto2} strokeWidth={TRAZO_ICONO} />
                          <Texto variante="secundario" className={activo ? 'text-acento' : 'text-texto'}>
                            {c}
                          </Texto>
                        </Chip>
                      );
                    })}
                  </View>
                )}
              />
            </View>

            {grupal ? (
              <>
                <View>
                  <Texto variante="etiqueta" className="mb-2">
                    ¿Quién pagó?
                  </Texto>
                  <Controller
                    control={control}
                    name="pagadoPorId"
                    render={({ field }) => (
                      <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup">
                        {miembros.map((m) => (
                          <Chip key={m.usuarioId} activo={field.value === m.usuarioId} onPress={() => field.onChange(m.usuarioId)} etiqueta={`Pagó ${m.nombre}`}>
                            <Avatar animal={m.avatarAnimal} fotoUrl={m.fotoUrl} accesorios={m.avatarAccesorios} tamano={24} />
                            <Texto variante="secundario" className={field.value === m.usuarioId ? 'text-acento' : 'text-texto'}>
                              {m.usuarioId === usuario?.id ? 'Yo' : m.nombre.split(' ')[0]}
                            </Texto>
                          </Chip>
                        ))}
                      </View>
                    )}
                  />
                  {errors.pagadoPorId ? (
                    <Texto variante="secundario" className="mt-2 text-peligro">
                      {errors.pagadoPorId.message}
                    </Texto>
                  ) : null}
                </View>

                <View>
                  <View className="mb-1 flex-row items-center justify-between">
                    <Texto variante="etiqueta">Se divide entre · {elegidos.length}</Texto>
                    <Presionable
                      onPress={() =>
                        setValue('participantesIds', elegidos.length === miembros.length ? [] : miembros.map((m) => m.usuarioId), {
                          shouldValidate: intentos > 0,
                        })
                      }
                      accessibilityRole="button"
                      hitSlop={8}
                    >
                      <Texto variante="secundario" className="text-acento">
                        {elegidos.length === miembros.length ? 'Quitar a todos' : 'Elegir a todos'}
                      </Texto>
                    </Presionable>
                  </View>
                  {miembros.map((m) => (
                    <FilaParticipante
                      key={m.usuarioId}
                      miembro={m}
                      elegido={participantesIds.includes(m.usuarioId)}
                      monto={montoDe(m.usuarioId)}
                      onCambiar={() => alternar(m.usuarioId)}
                    />
                  ))}
                  {errors.participantesIds ? (
                    <Texto variante="secundario" className="mt-1 text-peligro">
                      {errors.participantesIds.message}
                    </Texto>
                  ) : null}
                </View>
              </>
            ) : null}

            <BotonAnimado titulo={esEdicion ? 'Guardar cambios' : 'Guardar gasto'} icono={Check} onPress={enviar} cargando={guardar.isPending} />
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </Fondo>
  );
}
