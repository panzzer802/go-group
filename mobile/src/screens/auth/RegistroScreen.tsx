import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail, User } from '../../components/ui/iconos';
import { useRef, useState, type ComponentRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { AvisoError, BotonAnimado, CampoTexto, Encabezado, Fondo, Texto } from '../../components/ui';
import { haptica } from '../../hooks/haptica';
import { useRegistro } from '../../hooks/useAuth';
import type { PantallaRaiz } from '../../navigation/tipos';
import { registroSchema, type RegistroForm } from '../../schemas/authSchemas';
import { entrada } from '../../theme';

export function RegistroScreen({ navigation }: PantallaRaiz<'Registro'>) {
  const registro = useRegistro();
  const [errorApi, setErrorApi] = useState<string | null>(null);
  const [intentos, setIntentos] = useState(0);
  const refCorreo = useRef<ComponentRef<typeof TextInput>>(null);
  const refPassword = useRef<ComponentRef<typeof TextInput>>(null);
  const refConfirmar = useRef<ComponentRef<typeof TextInput>>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, submitCount },
  } = useForm<RegistroForm>({
    resolver: zodResolver(registroSchema),
    defaultValues: { nombre: '', correo: '', password: '', confirmar: '' },
  });

  const enviar = handleSubmit(
    ({ nombre, correo, password }) => {
      setErrorApi(null);
      registro.mutate(
        { nombre, correo, password },
        {
          onSuccess: () => haptica.exito(),
          onError: (e) => {
            haptica.error();
            setErrorApi(e.message);
            setIntentos((n) => n + 1);
          },
        },
      );
    },
    () => haptica.error(),
  );

  return (
    <Fondo bordes={['top', 'bottom']}>
      <Encabezado titulo="" onAtras={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <ScrollView contentContainerClassName="flex-grow px-5 pb-8" keyboardShouldPersistTaps="handled">
          <Animated.View entering={entrada()}>
            <Texto variante="display">Crea tu cuenta</Texto>
            <Texto variante="secundario" className="mb-6 mt-1">
              Organiza tu próximo viaje con tu grupo en minutos.
            </Texto>

            {/* Misma tarjeta que el inicio de sesión */}
            <View className="gap-4 rounded-2xl border border-borde bg-superficie p-5">
              <AvisoError mensaje={errorApi} sacudir={intentos} />

              <Controller
                control={control}
                name="nombre"
                render={({ field }) => (
                  <CampoTexto
                    etiqueta="Nombre"
                    placeholder="¿Cómo te llamas?"
                    autoComplete="name"
                    returnKeyType="next"
                    onSubmitEditing={() => refCorreo.current?.focus()}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.nombre?.message}
                    sacudir={submitCount}
                    icono={User}
                  />
                )}
              />

              <Controller
                control={control}
                name="correo"
                render={({ field }) => (
                  <CampoTexto
                    ref={refCorreo}
                    etiqueta="Correo"
                    placeholder="tu@correo.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    returnKeyType="next"
                    onSubmitEditing={() => refPassword.current?.focus()}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.correo?.message}
                    sacudir={submitCount}
                    icono={Mail}
                  />
                )}
              />

              <Controller
                control={control}
                name="password"
                render={({ field }) => (
                  <CampoTexto
                    ref={refPassword}
                    etiqueta="Contraseña"
                    placeholder="Mínimo 8, con letras y números"
                    esPassword
                    autoComplete="new-password"
                    returnKeyType="next"
                    onSubmitEditing={() => refConfirmar.current?.focus()}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.password?.message}
                    sacudir={submitCount}
                    icono={Lock}
                  />
                )}
              />

              <Controller
                control={control}
                name="confirmar"
                render={({ field }) => (
                  <CampoTexto
                    ref={refConfirmar}
                    etiqueta="Confirmar contraseña"
                    placeholder="Repite tu contraseña"
                    esPassword
                    returnKeyType="go"
                    onSubmitEditing={() => enviar()}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.confirmar?.message}
                    sacudir={submitCount}
                    icono={Lock}
                  />
                )}
              />

              <BotonAnimado titulo="Crear cuenta" onPress={enviar} cargando={registro.isPending} className="mt-2" />

              <View className="mt-2 flex-row items-center justify-center">
                <Texto variante="secundario">¿Ya tienes cuenta? </Texto>
                <Pressable onPress={() => navigation.goBack()} style={{ minHeight: 44, justifyContent: 'center' }} accessibilityRole="link">
                  <Texto variante="secundario" peso="semibold" className="text-acento">
                    Inicia sesión
                  </Texto>
                </Pressable>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Fondo>
  );
}
