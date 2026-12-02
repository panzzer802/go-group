import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { Alert, KeyboardAvoidingView, ScrollView, Switch, View } from 'react-native';

import { AvisoError, BotonAnimado, BotonIcono, CampoHora, CampoTexto, Encabezado, Fondo, Skeleton, Texto } from '../../components/ui';
import { Check, Plus, Trash2, X } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useEliminarPlantilla, useGuardarPlantilla, usePlantillasAdmin } from '../../hooks/useAdmin';
import type { PantallaRaiz } from '../../navigation/tipos';
import { montoANumero, plantillaSchema, type PlantillaForm } from '../../schemas/grupoSchemas';
import { colores, TRAZO_ICONO } from '../../theme';
import type { PlantillaDetalle } from '../../types/dtos';

const vacia: PlantillaForm = {
  titulo: '',
  destino: '',
  duracionDias: '3',
  personasMin: '2',
  personasMax: '8',
  costo: '',
  descripcion: '',
  activa: true,
  actividades: [{ dia: '1', hora: '10:00', titulo: '', costo: '' }],
};

function desdePlantilla(p: PlantillaDetalle): PlantillaForm {
  return {
    titulo: p.titulo,
    destino: p.destino,
    duracionDias: String(p.duracionDias),
    personasMin: String(p.personasMin),
    personasMax: String(p.personasMax),
    costo: String(p.costoEstimadoPorPersona),
    descripcion: p.descripcion ?? '',
    activa: p.activa,
    actividades: p.actividades.map((a) => ({
      dia: String(a.dia),
      hora: a.hora ? a.hora.slice(0, 5) : '',
      titulo: a.titulo,
      costo: a.costoEstimado != null ? String(a.costoEstimado) : '',
    })),
  };
}

/** Crear o editar una plantilla del catálogo con sus actividades (RF-15, solo Admin). */
export function FormularioPlantillaScreen({ navigation, route }: PantallaRaiz<'FormularioPlantilla'>) {
  const id = route.params?.id;
  const esEdicion = id !== undefined;
  const plantillas = usePlantillasAdmin();
  const existente = plantillas.data?.find((p) => p.id === id);
  const guardar = useGuardarPlantilla();
  const eliminar = useEliminarPlantilla();
  const [errorApi, setErrorApi] = useState<string | null>(null);
  const [intentos, setIntentos] = useState(0);

  const { control, handleSubmit, reset, formState: { errors } } = useForm<PlantillaForm>({ resolver: zodResolver(plantillaSchema), defaultValues: vacia });
  const { fields, append, remove } = useFieldArray({ control, name: 'actividades' });

  useEffect(() => {
    if (existente) reset(desdePlantilla(existente));
  }, [existente, reset]);

  const enviar = handleSubmit(
    (d) => {
      setErrorApi(null);
      guardar.mutate(
        {
          id,
          datos: {
            titulo: d.titulo.trim(),
            destino: d.destino.trim(),
            duracionDias: +d.duracionDias,
            personasMin: +d.personasMin,
            personasMax: +d.personasMax,
            costoEstimadoPorPersona: montoANumero(d.costo),
            descripcion: d.descripcion.trim() || null,
            imagenUrl: existente?.imagenUrl ?? null,
            activa: d.activa,
            actividades: d.actividades.map((a) => ({
              dia: +a.dia,
              hora: a.hora ? `${a.hora}:00` : null,
              titulo: a.titulo.trim(),
              costoEstimado: a.costo.trim() ? montoANumero(a.costo) : null,
            })),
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

  const confirmarEliminar = () => {
    if (!id) return;
    haptica.aviso();
    Alert.alert('Eliminar plantilla', 'Desaparecerá del catálogo. Los viajes que ya se crearon con ella se conservan. Si solo quieres ocultarla, desactiva "Visible".', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () =>
          eliminar.mutate(id, {
            onSuccess: () => {
              haptica.exito();
              navigation.goBack();
            },
            onError: (e) => Alert.alert('No se pudo eliminar', e.message),
          }),
      },
    ]);
  };

  const campo = (name: 'titulo' | 'destino' | 'costo' | 'descripcion' | 'duracionDias' | 'personasMin' | 'personasMax', etiqueta: string, extra: object = {}) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <CampoTexto etiqueta={etiqueta} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors[name]?.message} sacudir={intentos} {...extra} />
      )}
    />
  );

  return (
    <Fondo>
      <Encabezado titulo={esEdicion ? 'Editar plantilla' : 'Nueva plantilla'} tipoAtras="cerrar" onAtras={() => navigation.goBack()} />
      {esEdicion && !existente ? (
        <View className="gap-4 px-5 pt-4">
          <Skeleton alto={48} />
          <Skeleton alto={48} />
          <Skeleton alto={120} redondeo={12} />
        </View>
      ) : (
        <KeyboardAvoidingView behavior="padding" className="flex-1">
          <ScrollView contentContainerClassName="gap-5 px-5 pb-10 pt-4" keyboardShouldPersistTaps="handled">
            <AvisoError mensaje={errorApi} sacudir={intentos} />
            {campo('titulo', 'Título', { placeholder: 'Mazatlán playero con la banda', maxLength: 100 })}
            {campo('destino', 'Destino', { placeholder: 'Mazatlán, Sinaloa', maxLength: 120 })}
            <View className="flex-row gap-3">
              <View className="flex-1">{campo('duracionDias', 'Días', { keyboardType: 'number-pad', maxLength: 2 })}</View>
              <View className="flex-1">{campo('personasMin', 'Mín. personas', { keyboardType: 'number-pad', maxLength: 1 })}</View>
              <View className="flex-1">{campo('personasMax', 'Máx. personas', { keyboardType: 'number-pad', maxLength: 1 })}</View>
            </View>
            {campo('costo', 'Costo estimado por persona (MXN)', { keyboardType: 'decimal-pad', placeholder: '3500', maxLength: 11 })}
            {campo('descripcion', 'Descripción', { multiline: true, maxLength: 1000, placeholder: 'Qué incluye y qué no' })}
            <Controller
              control={control}
              name="activa"
              render={({ field }) => (
                <View className="flex-row items-center justify-between rounded-xl border border-borde bg-superficie px-4 py-3">
                  <View className="flex-1 pr-3">
                    <Texto>Visible en el catálogo</Texto>
                    <Texto variante="secundario">Si la apagas, los usuarios ya no la ven ni pueden usarla.</Texto>
                  </View>
                  <Switch value={field.value} onValueChange={field.onChange} trackColor={{ false: colores.borde, true: colores.acento }} thumbColor={colores.texto} accessibilityLabel="Visible en el catálogo" />
                </View>
              )}
            />

            <View className="gap-3">
              <Texto variante="etiqueta">Actividades · {fields.length}</Texto>
              {fields.map((f, i) => (
                <View key={f.id} className="gap-3 rounded-xl border border-borde p-3">
                  <View className="flex-row items-start gap-3">
                    <View style={{ width: 72 }}>
                      <Controller
                        control={control}
                        name={`actividades.${i}.dia`}
                        render={({ field }) => (
                          <CampoTexto etiqueta="Día" value={field.value} onChangeText={field.onChange} keyboardType="number-pad" maxLength={2} error={errors.actividades?.[i]?.dia?.message} />
                        )}
                      />
                    </View>
                    <View className="flex-1">
                      <Controller
                        control={control}
                        name={`actividades.${i}.hora`}
                        render={({ field }) => <CampoHora etiqueta="Hora" valor={field.value} onCambiar={field.onChange} error={errors.actividades?.[i]?.hora?.message} />}
                      />
                    </View>
                    <View className="mt-7">
                      <BotonIcono onPress={() => remove(i)} etiqueta={`Quitar la actividad ${i + 1}`}>
                        <X size={18} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
                      </BotonIcono>
                    </View>
                  </View>
                  <Controller
                    control={control}
                    name={`actividades.${i}.titulo`}
                    render={({ field }) => (
                      <CampoTexto etiqueta="Actividad" placeholder="Subida al Faro" value={field.value} onChangeText={field.onChange} maxLength={100} error={errors.actividades?.[i]?.titulo?.message} />
                    )}
                  />
                  <Controller
                    control={control}
                    name={`actividades.${i}.costo`}
                    render={({ field }) => (
                      <CampoTexto etiqueta="Costo (opcional)" placeholder="0" value={field.value} onChangeText={field.onChange} keyboardType="decimal-pad" maxLength={11} error={errors.actividades?.[i]?.costo?.message} />
                    )}
                  />
                </View>
              ))}
              <BotonAnimado
                titulo="Agregar actividad"
                icono={Plus}
                variante="fantasma"
                compacto
                onPress={() => append({ dia: fields.length ? String(Math.min(+(fields[fields.length - 1].dia || 1), 30)) : '1', hora: '', titulo: '', costo: '' })}
              />
            </View>

            <BotonAnimado titulo={esEdicion ? 'Guardar cambios' : 'Crear plantilla'} icono={Check} onPress={enviar} cargando={guardar.isPending} />
            {esEdicion ? <BotonAnimado titulo="Eliminar plantilla" icono={Trash2} variante="peligro" onPress={confirmarEliminar} cargando={eliminar.isPending} /> : null}
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </Fondo>
  );
}
