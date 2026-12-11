import { zodResolver } from '@hookform/resolvers/zod';
import { useIsFocused } from '@react-navigation/native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Keyboard, Pressable, TextInput, useWindowDimensions, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { AvisoError, BotonAnimado, CampoTexto, Fondo, Planeta, Texto } from '../../components/ui';
import { Eye, Lock, Mail } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useLogin, useProbarDemo } from '../../hooks/useAuth';
import type { PantallaRaiz } from '../../navigation/tipos';
import { loginSchema, type LoginForm } from '../../schemas/authSchemas';
import { useServidorStore } from '../../store/servidorStore';
import { colores, entrada } from '../../theme';
import { GOOGLE_CONFIGURADO } from '../../hooks/useGoogleAuth';
import { BotonGoogle } from './BotonGoogle';
import { Logo } from './Logo';

/** true mientras el teclado está abierto (para dejarle espacio al formulario). */
function useTecladoAbierto() {
  const [abierto, setAbierto] = useState(false);
  useEffect(() => {
    const mostrar = Keyboard.addListener('keyboardDidShow', () => setAbierto(true));
    const ocultar = Keyboard.addListener('keyboardDidHide', () => setAbierto(false));
    return () => {
      mostrar.remove();
      ocultar.remove();
    };
  }, []);
  return abierto;
}

/**
 * Inicio de sesión. Arriba, el planeta (el mismo de la Splash y de Inicio, así la entrada se
 * siente continua) con el logo; abajo, el formulario dentro de una tarjeta. Con el teclado
 * abierto el planeta se desvanece y se desmonta: deja espacio en pantallas de 5" y su reloj de
 * animación se detiene. KeyboardAwareScrollView desplaza la pantalla al campo enfocado.
 */
export function LoginScreen({ navigation }: PantallaRaiz<'Login'>) {
  const login = useLogin();
  const demo = useProbarDemo();
  const servidor = useServidorStore((s) => s.url);
  const enFoco = useIsFocused();
  const teclado = useTecladoAbierto();
  const { width } = useWindowDimensions();
  const tamanoPlaneta = Math.min(Math.round(width * 0.42), 172);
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
        <KeyboardAwareScrollView bottomOffset={32} contentContainerClassName="flex-grow justify-center px-5 py-6" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* Planeta y logo */}
          <View className="items-center">
            {!teclado ? (
              <Animated.View entering={FadeIn.duration(250)} exiting={FadeOut.duration(150)} style={{ height: tamanoPlaneta + 24 }}>
                <Planeta tamano={tamanoPlaneta} activo={enFoco && !teclado} />
              </Animated.View>
            ) : null}
            <Animated.View entering={entrada()}>
              <Logo grande={!teclado} />
            </Animated.View>
            {!teclado ? (
              <Texto variante="secundario" className="mt-1 text-center">
                Planea, divide y decide en grupo.
              </Texto>
            ) : null}
          </View>

          {/* Tarjeta del formulario */}
          <Animated.View style={{ backgroundColor: colores.superficie }} entering={entrada(80)} className="mt-6 gap-4 rounded-2xl border border-borde p-5">
            <View>
              <Texto variante="titulo">Inicia sesión</Texto>
              <Texto variante="secundario" className="mt-1">
                Entra para ver y organizar tus viajes.
              </Texto>
            </View>

            <AvisoError mensaje={errorApi} sacudir={intentos} />

            <Controller
              control={control}
              name="correo"
              render={({ field }) => (
                <CampoTexto
                  etiqueta="Correo"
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

            <BotonAnimado titulo="Iniciar sesión" onPress={enviar} cargando={login.isPending} className="mt-1" />

            {/* Google se oculta por completo (botón, separador y aviso) mientras no esté configurado. */}
            {GOOGLE_CONFIGURADO ? (
              <>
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
              </>
            ) : null}
          </Animated.View>

          <BotonAnimado
            titulo="Probar la demo"
            icono={Eye}
            variante="secundario"
            className="mt-4"
            cargando={demo.isPending}
            onPress={() => {
              setErrorApi(null);
              demo.mutate(undefined, {
                onSuccess: () => haptica.exito(),
                onError: (e) => {
                  haptica.error();
                  setErrorApi(e.message);
                  setIntentos((n) => n + 1);
                },
              });
            }}
          />

          <View className="mt-3 flex-row items-center justify-center">
            <Texto variante="secundario">¿No tienes cuenta? </Texto>
            <Pressable onPress={() => navigation.navigate('Registro')} style={{ minHeight: 44, justifyContent: 'center' }} accessibilityRole="link">
              <Texto variante="secundario" peso="semibold" className="text-acento">
                Regístrate
              </Texto>
            </Pressable>
          </View>

          <Pressable
            onPress={() => navigation.navigate('Servidor')}
            style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center' }}
            accessibilityRole="button"
            accessibilityLabel={`Servidor: ${servidor || 'sin configurar'}. Cambiar`}
          >
            <Texto variante="secundario" className="text-texto-3">
              Servidor: {servidor.replace(/^https?:\/\//, '') || 'sin configurar'}
            </Texto>
          </Pressable>
        </KeyboardAwareScrollView>
    </Fondo>
  );
}
