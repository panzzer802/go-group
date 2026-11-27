import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useState, type ComponentRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { AvisoError, BotonAnimado, CampoTexto, Fondo, Planeta, Texto } from '../../components/ui';
import { haptica } from '../../hooks/haptica';
import { useLogin } from '../../hooks/useAuth';
import type { PantallaRaiz } from '../../navigation/tipos';
import { loginSchema, type LoginForm } from '../../schemas/authSchemas';
import { entradaCascada } from '../../theme';
import { BotonGoogle } from './BotonGoogle';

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
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView contentContainerClassName="flex-grow justify-center px-6 py-8" keyboardShouldPersistTaps="handled">
          <Animated.View entering={entradaCascada(0)} className="items-center">
            <Planeta tamano={110} />
          </Animated.View>

          <Animated.View entering={entradaCascada(1)} className="mb-8 mt-6">
            <Texto peso="extrabold" className="text-center text-3xl">
              ¡Hola de nuevo!
            </Texto>
            <Texto className="mt-1 text-center text-sm text-white/60">Inicia sesión para ver tus viajes.</Texto>
          </Animated.View>

          <View className="gap-4">
            <Animated.View entering={entradaCascada(2)}>
              <AvisoError mensaje={errorApi} sacudir={intentos} />
            </Animated.View>

            <Animated.View entering={entradaCascada(3)}>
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
                    icono={<Texto>✉️</Texto>}
                  />
                )}
              />
            </Animated.View>

            <Animated.View entering={entradaCascada(4)}>
              <Controller
                control={control}
                name="password"
                render={({ field }) => (
                  <CampoTexto
                    ref={refPassword}
                    etiqueta="Contraseña"
                    placeholder="••••••••"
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
                    icono={<Texto>🔒</Texto>}
                  />
                )}
              />
            </Animated.View>

            <Animated.View entering={entradaCascada(5)} className="mt-2">
              <BotonAnimado titulo="Iniciar sesión" onPress={enviar} cargando={login.isPending} />
            </Animated.View>

            <Animated.View entering={entradaCascada(6)} className="flex-row items-center gap-3">
              <View className="h-px flex-1 bg-white/15" />
              <Texto className="text-xs text-white/40">o</Texto>
              <View className="h-px flex-1 bg-white/15" />
            </Animated.View>

            <Animated.View entering={entradaCascada(7)}>
              <BotonGoogle
                onError={(m) => {
                  setErrorApi(m);
                  setIntentos((n) => n + 1);
                }}
              />
            </Animated.View>

            <Animated.View entering={entradaCascada(8)} className="mt-4 flex-row justify-center">
              <Texto className="text-sm text-white/60">¿No tienes cuenta? </Texto>
              <Pressable onPress={() => navigation.navigate('Registro')} hitSlop={10} accessibilityRole="link">
                <Texto peso="bold" className="text-sm text-orange-300">
                  Regístrate
                </Texto>
              </Pressable>
            </Animated.View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Fondo>
  );
}
