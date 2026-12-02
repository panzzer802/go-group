import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';

import { AvisoError, BotonAnimado, BotonIcono, CampoTexto, Encabezado, Fondo, Texto } from '../../components/ui';
import { Check, Plus, X } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useCrearVotacion } from '../../hooks/useVotaciones';
import type { PantallaViaje } from '../../navigation/tipos';
import { MAX_OPCIONES, MIN_OPCIONES, votacionSchema, type VotacionForm } from '../../schemas/votacionSchemas';
import { colores, TRAZO_ICONO } from '../../theme';

/** Crear una votación (RF-12, solo el organizador): pregunta y de 2 a 8 opciones. */
export function FormularioVotacionScreen({ navigation, route }: PantallaViaje<'FormularioVotacion'>) {
  const { viajeId } = route.params;
  const crear = useCrearVotacion(viajeId);
  const [errorApi, setErrorApi] = useState<string | null>(null);
  const [intentos, setIntentos] = useState(0);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<VotacionForm>({
    resolver: zodResolver(votacionSchema),
    defaultValues: { pregunta: '', opciones: [{ texto: '' }, { texto: '' }] },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'opciones' });

  const enviar = handleSubmit(
    (d) => {
      setErrorApi(null);
      crear.mutate(
        { pregunta: d.pregunta.trim(), opciones: d.opciones.map((o) => o.texto.trim()).filter(Boolean) },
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

  const errorOpciones = errors.opciones?.message ?? errors.opciones?.root?.message;

  return (
    <Fondo>
      <Encabezado titulo="Nueva votación" tipoAtras="cerrar" onAtras={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <ScrollView contentContainerClassName="gap-6 px-5 pb-8 pt-4" keyboardShouldPersistTaps="handled">
          <AvisoError mensaje={errorApi} sacudir={intentos} />
          <Controller
            control={control}
            name="pregunta"
            render={({ field }) => (
              <CampoTexto etiqueta="Pregunta" placeholder="¿A dónde cenamos hoy?" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.pregunta?.message} sacudir={intentos} maxLength={150} autoFocus />
            )}
          />

          <View className="gap-3">
            <Texto variante="etiqueta">
              Opciones · {fields.length}/{MAX_OPCIONES}
            </Texto>
            {fields.map((f, i) => (
              <View key={f.id} className="flex-row items-start gap-2">
                <View className="flex-1">
                  <Controller
                    control={control}
                    name={`opciones.${i}.texto`}
                    render={({ field }) => (
                      <CampoTexto etiqueta={`Opción ${i + 1}`} placeholder={i === 0 ? 'Tacos' : i === 1 ? 'Mariscos' : 'Otra opción'} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.opciones?.[i]?.texto?.message} maxLength={100} />
                    )}
                  />
                </View>
                {fields.length > MIN_OPCIONES ? (
                  <View className="mt-7">
                    <BotonIcono onPress={() => remove(i)} etiqueta={`Quitar la opción ${i + 1}`}>
                      <X size={18} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
                    </BotonIcono>
                  </View>
                ) : null}
              </View>
            ))}
            {errorOpciones ? (
              <Texto variante="secundario" className="text-peligro">
                {errorOpciones}
              </Texto>
            ) : null}
            {fields.length < MAX_OPCIONES ? (
              <BotonAnimado titulo="Agregar opción" icono={Plus} variante="fantasma" compacto onPress={() => append({ texto: '' })} />
            ) : null}
          </View>

          <BotonAnimado titulo="Crear votación" icono={Check} onPress={enviar} cargando={crear.isPending} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Fondo>
  );
}
