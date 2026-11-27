import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { AvisoError, Avatar, BotonAnimado, CampoTexto, Fondo, Presionable, Texto } from '../../components/ui';
import { haptica } from '../../hooks/haptica';
import { useActualizarPerfil } from '../../hooks/useAuth';
import { perfilSchema, type PerfilForm } from '../../schemas/authSchemas';
import { useAuthStore } from '../../store/authStore';
import { AVATARES, CLAVES_AVATAR, entradaCascada, resortes, type ClaveAvatar } from '../../theme';

/** Opción de avatar: el elegido crece con resorte y muestra su anillo. */
function OpcionAvatar({ clave, elegido, onElegir }: { clave: ClaveAvatar; elegido: boolean; onElegir: () => void }) {
  const escala = useSharedValue(elegido ? 1.12 : 1);
  useEffect(() => {
    escala.value = withSpring(elegido ? 1.12 : 1, resortes.presion);
  }, [elegido, escala]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scale: escala.value }] }));

  return (
    <Presionable onPress={onElegir} accessibilityRole="radio" accessibilityState={{ selected: elegido }} accessibilityLabel={AVATARES[clave].nombre}>
      <Animated.View style={[estilo, { opacity: elegido ? 1 : 0.6 }]}>
        <Avatar animal={clave} tamano={52} anillo={elegido ? 3 : 0} />
      </Animated.View>
    </Presionable>
  );
}

export function PerfilScreen() {
  const usuario = useAuthStore((s) => s.usuario);
  const cerrarSesion = useAuthStore((s) => s.cerrarSesion);
  const actualizar = useActualizarPerfil();
  const [animal, setAnimal] = useState<string>(usuario?.avatarAnimal ?? 'panda');
  const [errorApi, setErrorApi] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, submitCount, isDirty },
  } = useForm<PerfilForm>({ resolver: zodResolver(perfilSchema), defaultValues: { nombre: usuario?.nombre ?? '' } });

  if (!usuario) return null;

  const hayCambios = isDirty || animal !== (usuario.avatarAnimal ?? 'panda');

  const guardar = handleSubmit(
    ({ nombre }) => {
      setErrorApi(null);
      actualizar.mutate(
        { nombre: nombre.trim(), avatarAnimal: animal, fotoUrl: usuario.fotoUrl },
        {
          onSuccess: () => {
            haptica.exito();
            setGuardado(true);
            setTimeout(() => setGuardado(false), 1800);
          },
          onError: (e) => {
            haptica.error();
            setErrorApi(e.message);
          },
        },
      );
    },
    () => haptica.error(),
  );

  const confirmarCerrarSesion = () => {
    haptica.aviso();
    Alert.alert('Cerrar sesión', '¿Seguro que quieres salir de tu cuenta?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: () => cerrarSesion() },
    ]);
  };

  return (
    <Fondo>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView contentContainerClassName="px-5 pb-32 pt-3" keyboardShouldPersistTaps="handled">
          <Animated.View entering={entradaCascada(0)}>
            <Texto peso="extrabold" className="text-3xl">
              Mi perfil
            </Texto>
          </Animated.View>

          <Animated.View entering={entradaCascada(1)} className="mt-6 items-center">
            <Avatar animal={animal} fotoUrl={usuario.fotoUrl} tamano={104} anillo={4} />
            <Texto peso="bold" className="mt-3 text-xl">
              {usuario.nombre}
            </Texto>
            <Texto className="text-sm text-white/60">{usuario.correo}</Texto>
            <View className="mt-2 flex-row gap-2">
              <View className="rounded-full bg-white/10 px-3 py-1">
                <Texto className="text-xs text-white/70">{usuario.proveedorAuth === 'Google' ? '🔵 Cuenta de Google' : '✉️ Correo y contraseña'}</Texto>
              </View>
              {usuario.rol === 'Admin' ? (
                <View className="rounded-full bg-amber-300/20 px-3 py-1">
                  <Texto className="text-xs text-amber-200">🛡️ Administrador</Texto>
                </View>
              ) : null}
            </View>
          </Animated.View>

          <Animated.View entering={entradaCascada(2)} className="mt-8 gap-3">
            <Texto peso="semibold" className="ml-1 text-xs uppercase tracking-wider text-white/60">
              Elige tu avatar
            </Texto>
            <View className="flex-row flex-wrap justify-between gap-y-4 rounded-3xl border border-white/10 bg-white/5 p-4">
              {CLAVES_AVATAR.map((clave) => (
                <View key={clave} style={{ width: '25%', alignItems: 'center' }}>
                  <OpcionAvatar
                    clave={clave}
                    elegido={animal === clave}
                    onElegir={() => {
                      haptica.seleccion();
                      setAnimal(clave);
                    }}
                  />
                </View>
              ))}
            </View>
          </Animated.View>

          <Animated.View entering={entradaCascada(3)} className="mt-6 gap-4">
            <Controller
              control={control}
              name="nombre"
              render={({ field }) => (
                <CampoTexto
                  etiqueta="Nombre visible"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.nombre?.message}
                  sacudir={submitCount}
                  maxLength={80}
                  icono={<Texto>🙂</Texto>}
                />
              )}
            />
            <AvisoError mensaje={errorApi} />
            <BotonAnimado
              titulo={guardado ? '¡Guardado! ✓' : 'Guardar cambios'}
              onPress={guardar}
              cargando={actualizar.isPending}
              deshabilitado={!hayCambios && !guardado}
            />
            <BotonAnimado titulo="Cerrar sesión" variante="peligro" onPress={confirmarCerrarSesion} />
          </Animated.View>

          <Texto className="mt-8 text-center text-xs text-white/30">GO-GROUP v1.0.0 · Semana 2</Texto>
        </ScrollView>
      </KeyboardAvoidingView>
    </Fondo>
  );
}
