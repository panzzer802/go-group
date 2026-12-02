import { zodResolver } from '@hookform/resolvers/zod';
import { Check, LogOut, ShieldCheck, User } from '../../components/ui/iconos';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, KeyboardAvoidingView, ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { AvisoError, Avatar, BotonAnimado, CampoTexto, Fondo, Presionable, Texto } from '../../components/ui';
import { haptica } from '../../hooks/haptica';
import { useActualizarPerfil } from '../../hooks/useAuth';
import type { PantallaTab } from '../../navigation/tipos';
import { perfilSchema, type PerfilForm } from '../../schemas/authSchemas';
import { useAuthStore } from '../../store/authStore';
import { AVATARES, CLAVES_AVATAR, entrada, type ClaveAvatar } from '../../theme';

/** Opción de avatar: el elegido se marca con un borde de acento (sin crecer, para no tocar a los vecinos). */
function OpcionAvatar({ clave, elegido, onElegir }: { clave: ClaveAvatar; elegido: boolean; onElegir: () => void }) {
  return (
    <Presionable
      onPress={onElegir}
      escala={0.94}
      accessibilityRole="radio"
      accessibilityState={{ selected: elegido }}
      accessibilityLabel={AVATARES[clave].nombre}
    >
      <Avatar animal={clave} tamano={52} elegido={elegido} />
    </Presionable>
  );
}

function Chip({ texto }: { texto: string }) {
  return (
    <View className="rounded-full border border-borde px-3 py-1">
      <Texto variante="secundario">{texto}</Texto>
    </View>
  );
}

export function PerfilScreen({ navigation }: PantallaTab<'Perfil'>) {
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
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <ScrollView contentContainerClassName="px-5 pb-32 pt-4" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Animated.View entering={entrada()}>
            <Texto variante="display">Perfil</Texto>
          </Animated.View>

          <Animated.View entering={entrada(60)} className="mt-6 items-center">
            <Avatar animal={animal} fotoUrl={usuario.fotoUrl} tamano={88} />
            <Texto variante="titulo" className="mt-3 text-center">
              {usuario.nombre}
            </Texto>
            <Texto variante="secundario">{usuario.correo}</Texto>
            <View className="mt-3 flex-row flex-wrap justify-center gap-2">
              <Chip texto={usuario.proveedorAuth === 'Google' ? 'Cuenta de Google' : 'Correo y contraseña'} />
              {usuario.rol === 'Admin' ? <Chip texto="Administrador" /> : null}
            </View>
          </Animated.View>

          <Animated.View entering={entrada(120)} className="mt-8 gap-3">
            <Texto variante="etiqueta">Avatar</Texto>
            <View className="flex-row flex-wrap gap-y-4 rounded-xl border border-borde bg-superficie py-4">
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

          <View className="mt-6 gap-4">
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
                  icono={User}
                />
              )}
            />
            <AvisoError mensaje={errorApi} />
            <BotonAnimado
              titulo={guardado ? 'Guardado' : 'Guardar cambios'}
              icono={guardado ? Check : undefined}
              onPress={guardar}
              cargando={actualizar.isPending}
              deshabilitado={!hayCambios && !guardado}
            />
            {usuario.rol === 'Admin' ? (
              <BotonAnimado titulo="Panel de administración" icono={ShieldCheck} variante="secundario" onPress={() => navigation.navigate('Admin')} />
            ) : null}
            <BotonAnimado titulo="Cerrar sesión" icono={LogOut} variante="peligro" onPress={confirmarCerrarSesion} />
          </View>

          <Texto variante="secundario" className="mt-8 text-center text-texto-3">
            GO-GROUP v1.0.0
          </Texto>
        </ScrollView>
      </KeyboardAvoidingView>
    </Fondo>
  );
}
