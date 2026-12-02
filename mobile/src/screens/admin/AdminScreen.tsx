import { memo, useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, RefreshControl, Switch, View } from 'react-native';

import { BotonIcono, CampoTexto, Encabezado, EstadoVacio, Fondo, PestanasAnimadas, Presionable, Skeleton, Texto, type OpcionPestana } from '../../components/ui';
import { ChevronRight, Compass, Plus, Search, Users, WifiOff } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useCambiarEstadoUsuario, usePlantillasAdmin, useUsuariosAdmin } from '../../hooks/useAdmin';
import type { PantallaRaiz } from '../../navigation/tipos';
import { useAuthStore } from '../../store/authStore';
import { colores, TRAZO_ICONO } from '../../theme';
import type { PlantillaDetalle, UsuarioAdmin } from '../../types/dtos';
import { pesos } from '../../utils/formato';

type Seccion = 'usuarios' | 'catalogo';

const SECCIONES: OpcionPestana<Seccion>[] = [
  { valor: 'usuarios', etiqueta: 'Usuarios', icono: Users },
  { valor: 'catalogo', etiqueta: 'Catálogo', icono: Compass },
];

/** Espera a que el usuario deje de escribir antes de buscar (menos peticiones). */
function useRetrasado(valor: string, ms = 350) {
  const [retrasado, setRetrasado] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setRetrasado(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return retrasado;
}

function Separador() {
  return <View className="h-px bg-borde" />;
}

const FilaUsuario = memo(function FilaUsuario({ u, esYo, ocupado, onCambiar }: { u: UsuarioAdmin; esYo: boolean; ocupado: boolean; onCambiar: (u: UsuarioAdmin) => void }) {
  return (
    <View className="flex-row items-center gap-3 py-3">
      <View className="min-w-0 flex-1">
        <Texto numberOfLines={1}>
          {u.nombre}
          {u.rol === 'Admin' ? <Texto className="text-acento"> · Admin</Texto> : null}
        </Texto>
        <Texto variante="secundario" numberOfLines={1}>
          {u.correo}
        </Texto>
      </View>
      <Texto variante="secundario" className={u.activo ? 'text-exito' : 'text-peligro'}>
        {u.activo ? 'Activa' : 'Desactivada'}
      </Texto>
      <Switch
        value={u.activo}
        onValueChange={() => onCambiar(u)}
        disabled={esYo || ocupado}
        trackColor={{ false: colores.borde, true: colores.acento }}
        thumbColor={colores.texto}
        accessibilityLabel={`${u.activo ? 'Desactivar' : 'Activar'} la cuenta de ${u.nombre}`}
      />
    </View>
  );
});

function Usuarios() {
  const miId = useAuthStore((s) => s.usuario?.id);
  const [texto, setTexto] = useState('');
  const buscar = useRetrasado(texto.trim());
  const usuarios = useUsuariosAdmin(buscar);
  const cambiar = useCambiarEstadoUsuario();
  const [refrescando, setRefrescando] = useState(false);

  const pedirCambio = useCallback(
    (u: UsuarioAdmin) => {
      const ejecutar = () =>
        cambiar.mutate(
          { id: u.id, activo: !u.activo },
          { onSuccess: () => haptica.exito(), onError: (e) => Alert.alert('No se pudo cambiar', e.message) },
        );
      if (!u.activo) return ejecutar();
      haptica.aviso();
      Alert.alert('Desactivar cuenta', `${u.nombre} ya no podrá iniciar sesión y se cerrará su sesión actual.`, [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Desactivar', style: 'destructive', onPress: ejecutar },
      ]);
    },
    [cambiar],
  );

  const renderItem = useCallback(
    ({ item }: { item: UsuarioAdmin }) => (
      <FilaUsuario u={item} esYo={item.id === miId} ocupado={cambiar.isPending && cambiar.variables?.id === item.id} onCambiar={pedirCambio} />
    ),
    [miId, cambiar.isPending, cambiar.variables, pedirCambio],
  );

  return (
    <FlatList
      data={usuarios.data ?? []}
      keyExtractor={(u) => String(u.id)}
      renderItem={renderItem}
      ItemSeparatorComponent={Separador}
      ListHeaderComponent={
        <View className="pb-2">
          <CampoTexto etiqueta="Buscar" placeholder="Nombre o correo" icono={Search} value={texto} onChangeText={setTexto} autoCapitalize="none" autoCorrect={false} returnKeyType="search" />
        </View>
      }
      ListEmptyComponent={
        usuarios.isPending ? (
          <View className="gap-3 pt-2">
            <Skeleton alto={48} />
            <Skeleton alto={48} />
            <Skeleton alto={48} />
          </View>
        ) : usuarios.isError ? (
          <EstadoVacio icono={WifiOff} titulo="No se pudieron cargar los usuarios" descripcion={usuarios.error.message} accion={{ titulo: 'Reintentar', onPress: () => usuarios.refetch() }} />
        ) : (
          <EstadoVacio icono={Users} titulo="Sin resultados" descripcion="Nadie coincide con esa búsqueda." />
        )
      }
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48 }}
      keyboardShouldPersistTaps="handled"
      style={{ opacity: usuarios.isPlaceholderData ? 0.6 : 1 }}
      refreshControl={
        <RefreshControl
          refreshing={refrescando}
          onRefresh={async () => {
            setRefrescando(true);
            await usuarios.refetch();
            setRefrescando(false);
          }}
          colors={[colores.acento]}
          tintColor={colores.acento}
          progressBackgroundColor={colores.superficie}
        />
      }
    />
  );
}

function Catalogo({ onAbrir }: { onAbrir: (id?: number) => void }) {
  const plantillas = usePlantillasAdmin();
  const renderItem = useCallback(
    ({ item: p }: { item: PlantillaDetalle }) => (
      <Presionable onPress={() => onAbrir(p.id)} accessibilityRole="button" accessibilityLabel={`Editar ${p.titulo}`} className="flex-row items-center gap-3 py-3.5">
        <View className="min-w-0 flex-1">
          <Texto numberOfLines={1}>{p.titulo}</Texto>
          <Texto variante="secundario" numberOfLines={1}>
            {p.duracionDias} días · {p.actividades.length} actividades · {pesos(p.costoEstimadoPorPersona)}
          </Texto>
        </View>
        <Texto variante="secundario" className={p.activa ? 'text-exito' : 'text-texto-3'}>
          {p.activa ? 'Visible' : 'Oculta'}
        </Texto>
        <ChevronRight size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
      </Presionable>
    ),
    [onAbrir],
  );

  return (
    <FlatList
      data={plantillas.data ?? []}
      keyExtractor={(p) => String(p.id)}
      renderItem={renderItem}
      ItemSeparatorComponent={Separador}
      ListEmptyComponent={
        plantillas.isPending ? (
          <View className="gap-3 pt-2">
            <Skeleton alto={56} />
            <Skeleton alto={56} />
          </View>
        ) : plantillas.isError ? (
          <EstadoVacio icono={WifiOff} titulo="No se pudo cargar el catálogo" descripcion={plantillas.error.message} accion={{ titulo: 'Reintentar', onPress: () => plantillas.refetch() }} />
        ) : (
          <EstadoVacio icono={Compass} titulo="El catálogo está vacío" descripcion="Crea la primera plantilla." accion={{ titulo: 'Nueva plantilla', onPress: () => onAbrir() }} />
        )
      }
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48 }}
    />
  );
}

/** Panel de administración (RF-15): activar o desactivar cuentas y administrar el catálogo. Solo rol Admin. */
export function AdminScreen({ navigation }: PantallaRaiz<'Admin'>) {
  const esAdmin = useAuthStore((s) => s.usuario?.rol === 'Admin');
  const [seccion, setSeccion] = useState<Seccion>('usuarios');
  const abrirPlantilla = useCallback((id?: number) => navigation.navigate('FormularioPlantilla', id ? { id } : undefined), [navigation]);

  return (
    <Fondo>
      <Encabezado
        titulo="Administración"
        onAtras={() => navigation.goBack()}
        derecha={
          seccion === 'catalogo' ? (
            <BotonIcono onPress={() => abrirPlantilla()} etiqueta="Nueva plantilla">
              <Plus size={22} color={colores.texto} strokeWidth={TRAZO_ICONO} />
            </BotonIcono>
          ) : undefined
        }
      />
      {!esAdmin ? (
        <View className="flex-1 justify-center px-5">
          <EstadoVacio icono={Users} titulo="Solo para administradores" descripcion="Tu cuenta no tiene acceso a este panel." />
        </View>
      ) : (
        <>
          <View className="px-5 pb-4">
            <PestanasAnimadas opciones={SECCIONES} valor={seccion} onCambiar={setSeccion} />
          </View>
          {seccion === 'usuarios' ? <Usuarios /> : <Catalogo onAbrir={abrirPlantilla} />}
        </>
      )}
    </Fondo>
  );
}
