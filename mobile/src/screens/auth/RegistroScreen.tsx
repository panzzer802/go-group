import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useState, type ComponentRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { AvisoError, BotonAnimado, CampoTexto, Encabezado, Fondo, Texto } from '../../components/ui';
import { haptica } from '../../hooks/haptica';
import { useRegistro } from '../../hooks/useAuth';
import type { PantallaRaiz } from '../../navigation/tipos';
import { registroSchema, type RegistroForm } from '../../schemas/authSchemas';
import { entradaCascada } from '../../theme';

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
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView contentContainerClassName="flex-grow px-6 pb-8" keyboardShouldPersistTaps="handled">
          <Animated.View entering={entradaCascada(0)} className="mb-6">
            <Texto peso="extrabold" className="text-3xl">
              Crea tu cuenta ✈️
            </Texto>
            <Texto className="mt-1 text-sm text-white/60">Organiza tu próximo viaje con tu banda en minutos.</Texto>
          </Animated.View>

          <View className="gap-4">
            <AvisoError mensaje={errorApi} sacudir={intentos} />

            <Animated.View entering={entradaCascada(1)}>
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
                    icono={<Texto>🙂</Texto>}
                  />
                )}
              />
            </Animated.View>

            <Animated.View entering={entradaCascada(2)}>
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
                    icono={<Texto>✉️</Texto>}
                  />
                )}
              />
            </Animated.View>

            <Animated.View entering={entradaCascada(3)}>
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
                    icono={<Texto>🔒</Texto>}
                  />
                )}
              />
            </Animated.View>

            <Animated.View entering={entradaCascada(4)}>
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
                    icono={<Texto>✅</Texto>}
                  />
                )}
              />
            </Animated.View>

            <Animated.View entering={entradaCascada(5)} className="mt-2">
              <BotonAnimado titulo="Crear cuenta" onPress={enviar} cargando={registro.isPending} />
            </Animated.View>

            <Animated.View entering={entradaCascada(6)} className="mt-2 flex-row justify-center">
              <Texto className="text-sm text-white/60">¿Ya tienes cuenta? </Texto>
              <Pressable onPress={() => navigation.goBack()} hitSlop={10} accessibilityRole="link">
                <Texto peso="bold" className="text-sm text-orange-300">
                  Inicia sesión
                </Texto>
              </Pressable>
            </Animated.View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Fondo>
  );
}
