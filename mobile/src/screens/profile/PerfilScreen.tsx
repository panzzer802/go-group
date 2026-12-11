import { zodResolver } from '@hookform/resolvers/zod';
import * as ImagePicker from 'expo-image-picker';
import { Check, ImagePlus, LogOut, Pencil, Server, ShieldCheck, Trash2, User } from '../../components/ui/iconos';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, Modal, ScrollView, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Animated from 'react-native-reanimated';

import { AvisoError, Avatar, BotonAnimado, CampoTexto, Fondo, HojaInferior, Presionable, Texto } from '../../components/ui';
import { haptica } from '../../hooks/haptica';
import { useActualizarPerfil, useFotoPerfil } from '../../hooks/useAuth';
import type { PantallaTab } from '../../navigation/tipos';
import { perfilSchema, type PerfilForm } from '../../schemas/authSchemas';
import { useAuthStore } from '../../store/authStore';
import { ACCESORIOS, alternarAccesorio, AVATARES, CLAVES_ACCESORIO, CLAVES_AVATAR, entrada, ordenarAccesorios, type ClaveAvatar } from '../../theme';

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
  const [accesorios, setAccesorios] = useState<string[]>(ordenarAccesorios(usuario?.avatarAccesorios));
  const [errorApi, setErrorApi] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);
  const [editorAbierto, setEditorAbierto] = useState(false);
  const foto = useFotoPerfil();

  const elegirFoto = async () => {
    setErrorApi(null);
    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) return setErrorApi('Permite el acceso a tus fotos para elegir tu foto de perfil.');
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [1, 1] });
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    if (a.fileSize && a.fileSize > 5 * 1024 * 1024) return setErrorApi('La foto pesa más de 5 MB. Elige otra.');
    const png = a.mimeType === 'image/png';
    foto.subir.mutate(
      { uri: a.uri, mimeType: png ? 'image/png' : 'image/jpeg', nombre: png ? 'foto.png' : 'foto.jpg' },
      { onSuccess: () => haptica.exito(), onError: (e) => { haptica.error(); setErrorApi(e.message); } },
    );
  };

  const quitarFoto = () =>
    foto.quitar.mutate(undefined, { onSuccess: () => haptica.exito(), onError: (e) => setErrorApi(e.message) });

  const {
    control,
    handleSubmit,
    formState: { errors, submitCount, isDirty },
  } = useForm<PerfilForm>({ resolver: zodResolver(perfilSchema), defaultValues: { nombre: usuario?.nombre ?? '' } });

  if (!usuario) return null;

  const accesoriosGuardados = ordenarAccesorios(usuario.avatarAccesorios).join(',');
  const hayCambios = isDirty || animal !== (usuario.avatarAnimal ?? 'panda') || accesorios.join(',') !== accesoriosGuardados;

  const guardar = handleSubmit(
    ({ nombre }) => {
      setErrorApi(null);
      actualizar.mutate(
        { nombre: nombre.trim(), avatarAnimal: animal, fotoUrl: usuario.fotoUrl, avatarAccesorios: accesorios },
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
        <KeyboardAwareScrollView bottomOffset={32} contentContainerClassName="px-5 pb-32 pt-4" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Animated.View entering={entrada()}>
            <Texto variante="display">Perfil</Texto>
          </Animated.View>

          <Animated.View entering={entrada(60)} className="mt-6 items-center">
            <Avatar animal={animal} fotoUrl={usuario.fotoUrl} accesorios={accesorios} tamano={88} />
            <Texto variante="titulo" className="mt-3 text-center">
              {usuario.nombre}
            </Texto>
            <Texto variante="secundario">{usuario.correo}</Texto>
            <View className="mt-3 flex-row flex-wrap justify-center gap-2">
              <Chip texto={usuario.proveedorAuth === 'Google' ? 'Cuenta de Google' : 'Correo y contraseña'} />
              {usuario.rol === 'Admin' ? <Chip texto="Administrador" /> : null}
            </View>
          </Animated.View>

          <Animated.View entering={entrada(120)} className="mt-6 gap-3">
            {/* RF-03: foto propia; sin foto se usa el avatar de animal con sus accesorios. */}
            <View className="flex-row gap-3">
              <View className="flex-1">
                <BotonAnimado titulo={usuario.fotoUrl ? 'Cambiar foto' : 'Subir foto'} icono={ImagePlus} variante="secundario" compacto onPress={elegirFoto} cargando={foto.subir.isPending} />
              </View>
              {usuario.fotoUrl ? (
                <View className="flex-1">
                  <BotonAnimado titulo="Quitar foto" icono={Trash2} variante="secundario" compacto onPress={quitarFoto} cargando={foto.quitar.isPending} />
                </View>
              ) : null}
            </View>
            <BotonAnimado titulo="Editar avatar y accesorios" icono={Pencil} variante="secundario" onPress={() => setEditorAbierto(true)} />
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
            <BotonAnimado titulo="Servidor" icono={Server} variante="secundario" onPress={() => navigation.navigate('Servidor')} />
            <BotonAnimado titulo="Cerrar sesión" icono={LogOut} variante="peligro" onPress={confirmarCerrarSesion} />
          </View>

          <Texto variante="secundario" className="mt-8 text-center text-texto-3">
            GO-GROUP v1.0.0
          </Texto>
        </KeyboardAwareScrollView>

      {/* Editor del avatar en una hoja desplegable (Modal propio porque la barra de pestañas queda encima de la pantalla). */}
      <Modal visible={editorAbierto} transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={() => setEditorAbierto(false)}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <HojaInferior onCerrada={() => setEditorAbierto(false)}>
            {(cerrar) => (
              <>
                <View className="mb-3 flex-row items-center gap-3">
                  <Avatar animal={animal} fotoUrl={usuario.fotoUrl} accesorios={accesorios} tamano={56} />
                  <View className="flex-1">
                    <Texto variante="titulo">Tu avatar</Texto>
                    <Texto variante="secundario">Elige un animal y hasta un accesorio por zona.</Texto>
                  </View>
                </View>
                <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} showsVerticalScrollIndicator={false}>
          <View className="gap-3">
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
                  </View>

                  <View className="mt-5 gap-3">
                    <Texto variante="etiqueta">Accesorios</Texto>
                    <Texto variante="secundario">Uno por zona: cabeza, ojos y cuello.</Texto>
                    <View className="flex-row flex-wrap gap-2">
                      {CLAVES_ACCESORIO.map((clave) => {
                        const puesto = accesorios.includes(clave);
                        return (
                          <Presionable
                            key={clave}
                            onPress={() => {
                              haptica.seleccion();
                              setAccesorios((a) => alternarAccesorio(a, clave));
                            }}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: puesto }}
                            accessibilityLabel={ACCESORIOS[clave].nombre}
                            className={`flex-row items-center gap-2 rounded-xl border py-1.5 pl-1.5 pr-3 ${puesto ? 'border-acento bg-acento/10' : 'border-borde'}`}
                          >
                            <Avatar animal={animal} accesorios={[clave]} tamano={32} />
                            <Texto variante="secundario" className={puesto ? 'text-acento' : 'text-texto'}>
                              {ACCESORIOS[clave].nombre}
                            </Texto>
                          </Presionable>
                        );
                      })}
                    </View>
                  </View>

                </ScrollView>
                <BotonAnimado
                  titulo={hayCambios ? 'Guardar avatar' : 'Listo'}
                  className="mt-4"
                  cargando={actualizar.isPending}
                  onPress={() => {
                    if (hayCambios) guardar();
                    cerrar();
                  }}
                />
              </>
            )}
          </HojaInferior>
        </GestureHandlerRootView>
      </Modal>
    </Fondo>
  );
}
