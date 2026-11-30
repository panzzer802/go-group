import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail } from '../../components/ui/iconos';
import { useRef, useState, type ComponentRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { AvisoError, BotonAnimado, CampoTexto, Fondo, Texto } from '../../components/ui';
import { haptica } from '../../hooks/haptica';
import { useLogin } from '../../hooks/useAuth';
import type { PantallaRaiz } from '../../navigation/tipos';
import { loginSchema, type LoginForm } from '../../schemas/authSchemas';
import { entrada } from '../../theme';
import { BotonGoogle } from './BotonGoogle';
import { Logo } from './Logo';

/**
 * Inicio de sesión. Todo entra con un solo desvanecimiento. KeyboardAvoidingView con "padding"
 * en ambas plataformas para que el teclado no tape la contraseña ni el botón.
 */
export function LoginScreen({ navigation }: PantallaRaiz<'Login'>) {
  const login = useLogin();
  const [errorApi, setErrorApi] = useState<string | null>(null);
  const [intentos, setIntentos] = useState(0);
  const refPassword = useRef<ComponentRef<typeof TextInput>>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, submitCount },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema), defaultValues: { correo: '', password: '' } });

  const enviar = handleSubmit(
    (datos) => {
      setErrorApi(null);
      login.mutate(datos, {
        onSuccess: () => haptica.exito(),
        onError: (e) => {
          haptica.error();
          setErrorApi(e.message);
          setIntentos((n) => n + 1);
        },
      });
    },
    () => haptica.error(),
  );

  return (
    <Fondo bordes={['top', 'bottom']}>
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <ScrollView contentContainerClassName="flex-grow justify-center px-5 py-8" keyboardShouldPersistTaps="handled">
          <Animated.View entering={entrada()}>
            <Logo />
            <Texto variante="display" className="mt-10">
              Inicia sesión
            </Texto>
            <Texto variante="secundario" className="mb-8 mt-1">
              Entra para ver y organizar tus viajes.
            </Texto>

            <View className="gap-4">
              <AvisoError mensaje={errorApi} sacudir={intentos} />

              <Controller
                control={control}
                name="correo"
                render={({ field }) => (
                  <CampoTexto
                    etiqueta="Correo"
                    placeholder="tu@correo.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    textContentType="emailAddress"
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
                    placeholder="Tu contraseña"
                    esPassword
                    autoComplete="current-password"
                    textContentType="password"
                    returnKeyType="go"
                    onSubmitEditing={() => enviar()}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.password?.message}
                    sacudir={submitCount}
                    icono={Lock}
                  />
                )}
              />

              <BotonAnimado titulo="Iniciar sesión" onPress={enviar} cargando={login.isPending} className="mt-2" />

              <View className="flex-row items-center gap-3">
                <View className="h-px flex-1 bg-borde" />
                <Texto variante="secundario">o</Texto>
                <View className="h-px flex-1 bg-borde" />
              </View>

              <BotonGoogle
                onError={(m) => {
                  setErrorApi(m);
                  setIntentos((n) => n + 1);
                }}
              />

              <View className="mt-4 flex-row justify-center">
                <Texto variante="secundario">¿No tienes cuenta? </Texto>
                <Pressable onPress={() => navigation.navigate('Registro')} hitSlop={10} accessibilityRole="link">
                  <Texto variante="secundario" peso="semibold" className="text-acento">
                    Regístrate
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
