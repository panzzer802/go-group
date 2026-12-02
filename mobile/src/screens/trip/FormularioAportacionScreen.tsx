import { zodResolver } from '@hookform/resolvers/zod';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Image, KeyboardAvoidingView, ScrollView, View } from 'react-native';

import { AvisoError, BotonAnimado, CampoTexto, Encabezado, Fondo, Presionable, Texto } from '../../components/ui';
import { Banknote, Check, ImagePlus } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useRegistrarAportacion } from '../../hooks/useGrupo';
import type { PantallaViaje } from '../../navigation/tipos';
import { aportacionSchema, montoANumero, type AportacionForm } from '../../schemas/grupoSchemas';
import { colores, TRAZO_ICONO } from '../../theme';

const CINCO_MB = 5 * 1024 * 1024;

/**
 * Registrar mi aportación a la vaca (RF-11): monto y foto del comprobante de la galería.
 * La foto se comprime al elegirla (quality 0.7) para no pasar de 5 MB; el servidor vuelve a
 * revisar el tamaño y que sea JPG o PNG.
 */
export function FormularioAportacionScreen({ navigation, route }: PantallaViaje<'FormularioAportacion'>) {
  const { viajeId } = route.params;
  const registrar = useRegistrarAportacion(viajeId);
  const [errorApi, setErrorApi] = useState<string | null>(null);
  const [intentos, setIntentos] = useState(0);
  const {
    control,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = useForm<AportacionForm>({ resolver: zodResolver(aportacionSchema), defaultValues: { monto: '' } });
  const imagen = watch('comprobante');

  const elegirFoto = async () => {
    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) {
      setError('comprobante', { message: 'Permite el acceso a tus fotos para adjuntar el comprobante.' });
      return;
    }
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsMultipleSelection: false });
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    if (a.fileSize && a.fileSize > CINCO_MB) {
      setError('comprobante', { message: 'La foto pesa más de 5 MB. Elige otra o recórtala.' });
      return;
    }
    const png = a.mimeType === 'image/png';
    haptica.seleccion();
    setValue('comprobante', { uri: a.uri, mimeType: png ? 'image/png' : 'image/jpeg', nombre: png ? 'comprobante.png' : 'comprobante.jpg' }, { shouldValidate: true });
  };

  const enviar = handleSubmit(
    (d) => {
      setErrorApi(null);
      registrar.mutate(
        { monto: montoANumero(d.monto), imagen: d.comprobante },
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

  return (
    <Fondo>
      <Encabezado titulo="Mi aportación" tipoAtras="cerrar" onAtras={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <ScrollView contentContainerClassName="gap-6 px-5 pb-8 pt-4" keyboardShouldPersistTaps="handled">
          <AvisoError mensaje={errorApi} sacudir={intentos} />
          <Controller
            control={control}
            name="monto"
            render={({ field }) => (
              <CampoTexto etiqueta="Monto (MXN)" placeholder="0.00" icono={Banknote} keyboardType="decimal-pad" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.monto?.message} sacudir={intentos} maxLength={11} />
            )}
          />

          <View className="gap-2">
            <Texto variante="etiqueta">Comprobante</Texto>
            <Presionable
              onPress={elegirFoto}
              accessibilityRole="button"
              accessibilityLabel={imagen ? 'Cambiar la foto del comprobante' : 'Elegir la foto del comprobante'}
              className={`items-center justify-center overflow-hidden rounded-xl border border-dashed bg-superficie ${errors.comprobante ? 'border-peligro' : 'border-borde'}`}
              style={{ height: 220 }}
            >
              {imagen ? (
                <Image source={{ uri: imagen.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityIgnoresInvertColors />
              ) : (
                <View className="items-center gap-2">
                  <ImagePlus size={28} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
                  <Texto variante="secundario">Elegir foto (JPG o PNG, máximo 5 MB)</Texto>
                </View>
              )}
            </Presionable>
            {imagen ? (
              <Texto variante="secundario" className="text-acento" onPress={elegirFoto}>
                Cambiar foto
              </Texto>
            ) : null}
            {errors.comprobante ? (
              <Texto variante="secundario" className="text-peligro">
                {errors.comprobante.message}
              </Texto>
            ) : null}
          </View>

          <Texto variante="secundario" className="text-texto-3">
            GO-GROUP no mueve dinero: solo registra que aportaste. El organizador confirmará tu aportación al revisar el comprobante.
          </Texto>
          <BotonAnimado titulo="Enviar aportación" icono={Check} onPress={enviar} cargando={registrar.isPending} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Fondo>
  );
}
