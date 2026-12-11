import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, RefreshControl, TextInput, View } from 'react-native';
import Animated, { FadeIn, LinearTransition, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BotonIcono, Encabezado, EstadoVacio, Fondo, PestanasAnimadas, Presionable, Skeleton, Texto } from '../../components/ui';
import { Check, ChevronRight, Luggage, Plus, WifiOff } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useCrearArticulo, useEditarArticulo, useEquipaje } from '../../hooks/useEquipaje';
import { useViaje } from '../../hooks/useViajes';
import type { PantallaViaje, TripStackParamList } from '../../navigation/tipos';
import { useAuthStore } from '../../store/authStore';
import { colores, familias, MAX_ESCALA_LETRA, TRAZO_ICONO } from '../../theme';
import type { ArticuloEquipaje } from '../../types/dtos';

type Filtro = 'todo' | 'mio' | 'pendiente';
const clave = (a: ArticuloEquipaje) => String(a.id);

/** Barra de avance: cuánto está empacado. La anchura se anima en el hilo de UI. */
function Avance({ hechos, total }: { hechos: number; total: number }) {
  const fraccion = total === 0 ? 0 : hechos / total;
  const avance = useSharedValue(fraccion);
  useEffect(() => {
    avance.value = withTiming(fraccion, { duration: 250 });
  }, [avance, fraccion]);
  const estilo = useAnimatedStyle(() => ({ width: `${avance.value * 100}%` }));
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={`${hechos} de ${total} empacados`} accessibilityValue={{ min: 0, max: total, now: hechos }}>
      <View className="flex-row items-baseline justify-between">
        <Texto variante="etiqueta">Empacado</Texto>
        <Texto variante="secundario">
          {hechos} de {total}
        </Texto>
      </View>
      <View className="mt-2 h-2 overflow-hidden rounded-full bg-borde">
        <Animated.View style={[{ backgroundColor: colores.exito }, estilo]} className="h-2 rounded-full" />
      </View>
    </View>
  );
}

function Fila({ a, grupal, miId, onMarcar, onAbrir, bloqueado }: { a: ArticuloEquipaje; grupal: boolean; miId: number; onMarcar: (a: ArticuloEquipaje) => void; onAbrir: (a: ArticuloEquipaje) => void; bloqueado: boolean }) {
  const quien = a.asignadoAId === null ? 'Sin asignar' : a.asignadoAId === miId ? 'Lo llevas tú' : `Lo lleva ${a.asignadoANombre?.split(' ')[0]}`;
  return (
    <Animated.View layout={LinearTransition} entering={FadeIn.duration(200)} className="flex-row items-center border-b border-borde">
      <Presionable
        onPress={() => onMarcar(a)}
        disabled={bloqueado}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: a.empacado, disabled: bloqueado }}
        accessibilityLabel={`${a.nombre}, ${a.empacado ? 'empacado' : 'sin empacar'}`}
        className="items-center pr-2"
      >
        <View className={`h-6 w-6 items-center justify-center rounded-md border ${a.empacado ? 'border-exito bg-exito' : 'border-texto-3'}`}>
          {a.empacado ? <Check size={16} color={colores.fondo} strokeWidth={2.5} /> : null}
        </View>
      </Presionable>
      <Presionable onPress={() => onAbrir(a)} accessibilityRole="button" accessibilityLabel={`Editar ${a.nombre}`} accessibilityHint={grupal ? quien : undefined} className="flex-1 flex-row items-center gap-2 py-3">
        <View className="min-w-0 flex-1">
          <Texto numberOfLines={2} className={a.empacado ? 'text-texto-3 line-through' : ''}>
            {a.nombre}
          </Texto>
          {grupal ? (
            <Texto variante="secundario" className={a.asignadoAId === miId ? 'text-acento' : ''}>
              {quien}
            </Texto>
          ) : null}
        </View>
        <ChevronRight size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
      </Presionable>
    </Animated.View>
  );
}

/**
 * Lista de equipaje compartida (RF-22): qué lleva cada quien y qué ya está empacado.
 * En un viaje individual es una lista personal, sin asignar personas.
 */
export function EquipajeScreen({ route }: PantallaViaje<'Equipaje'>) {
  return <ContenidoEquipaje viajeId={route.params.viajeId} />;
}

/**
 * Lista de equipaje (RF-22). `incrustado` = dentro de la pestaña "Grupo" o "Equipaje" del viaje: sin
 * encabezado ni scroll propio, y el campo para agregar va arriba de la lista.
 */
export function ContenidoEquipaje({ viajeId, incrustado = false }: { viajeId: number; incrustado?: boolean }) {
  const navigation = useNavigation<NativeStackNavigationProp<TripStackParamList>>();
  const { bottom } = useSafeAreaInsets();
  const miId = useAuthStore((s) => s.usuario?.id ?? 0);
  const invitado = useAuthStore((s) => s.soloLectura);
  const viaje = useViaje(viajeId);
  const lista = useEquipaje(viajeId);
  const crear = useCrearArticulo(viajeId);
  const editar = useEditarArticulo(viajeId);
  const [filtro, setFiltro] = useState<Filtro>('todo');
  const [texto, setTexto] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [refrescando, setRefrescando] = useState(false);
  const grupal = viaje.data?.tipo === 'Grupal';

  const todos = lista.data ?? [];
  const visibles = useMemo(
    () => todos.filter((a) => (filtro === 'mio' ? a.asignadoAId === miId : filtro === 'pendiente' ? !a.empacado : true)),
    [todos, filtro, miId],
  );

  const agregar = () => {
    const nombre = texto.trim();
    if (!nombre) return;
    crear.mutate(
      { nombre, asignadoAId: grupal && filtro === 'mio' ? miId : null, empacado: false },
      {
        onSuccess: () => {
          haptica.exito();
          setTexto('');
        },
        onError: (e) => setError(e.message),
      },
    );
  };

  const marcar = useCallback(
    (a: ArticuloEquipaje) => {
      haptica.seleccion();
      editar.mutate(
        { id: a.id, datos: { nombre: a.nombre, asignadoAId: a.asignadoAId, empacado: !a.empacado } },
        { onError: (e) => Alert.alert('No se pudo guardar', e.message) },
      );
    },
    [editar],
  );
  const abrir = useCallback((a: ArticuloEquipaje) => navigation.navigate('ArticuloEquipaje', { viajeId, articuloId: a.id }), [navigation, viajeId]);
  const renderItem = useCallback(
    ({ item }: { item: ArticuloEquipaje }) => <Fila a={item} grupal={grupal} miId={miId} onMarcar={marcar} onAbrir={abrir} bloqueado={invitado} />,
    [grupal, miId, marcar, abrir, invitado],
  );

  const refrescar = async () => {
    setRefrescando(true);
    await lista.refetch();
    setRefrescando(false);
  };

  const vacio = lista.isPending ? (
    <View className="gap-2" accessibilityLabel="Cargando la lista de equipaje">
      <Skeleton alto={52} redondeo={12} />
      <Skeleton alto={52} redondeo={12} />
      <Skeleton alto={52} redondeo={12} />
    </View>
  ) : lista.isError ? (
    <EstadoVacio icono={WifiOff} titulo="No se pudo cargar la lista" descripcion={lista.error.message} accion={{ titulo: 'Reintentar', onPress: () => lista.refetch() }} />
  ) : todos.length === 0 ? (
    <EstadoVacio
      icono={Luggage}
      titulo="La lista está vacía"
      descripcion={grupal ? 'Anota lo que hay que llevar y quién se encarga de cada cosa.' : 'Anota lo que no debe faltar en tu maleta.'}
    />
  ) : (
    <Texto variante="secundario" className="py-6 text-center">
      {filtro === 'mio' ? 'No tienes nada asignado.' : 'Todo está empacado.'}
    </Texto>
  );

  // Campo para agregar: abajo en la pantalla propia; arriba de la lista dentro de la pestaña del viaje.
  const campo = (
    <>
      {error ? (
        <Texto variante="secundario" className="mb-2 text-peligro">
          {error}
        </Texto>
      ) : null}
      <View className="flex-row items-center gap-2">
        <TextInput
          value={texto}
          onChangeText={(t) => {
            setTexto(t);
            setError(null);
          }}
          onSubmitEditing={agregar}
          submitBehavior="submit"
          returnKeyType="done"
          placeholder={filtro === 'mio' ? 'Algo que llevarás tú' : 'Agregar artículo'}
          placeholderTextColor={colores.texto3}
          selectionColor={colores.acento}
          cursorColor={colores.acento}
          maxLength={80}
          maxFontSizeMultiplier={MAX_ESCALA_LETRA}
          accessibilityLabel="Nuevo artículo"
          className="h-12 flex-1 rounded-xl border border-borde bg-superficie px-4"
          style={{ fontFamily: familias.regular, fontSize: 15, color: colores.texto }}
        />
        <BotonIcono onPress={agregar} etiqueta="Agregar artículo" deshabilitado={!texto.trim() || crear.isPending}>
          <Plus size={22} color={texto.trim() ? colores.acento : colores.texto3} strokeWidth={TRAZO_ICONO} />
        </BotonIcono>
      </View>
    </>
  );
  const barra = invitado ? null : incrustado ? (
    <View className="mb-4">{campo}</View>
  ) : (
    <View className="border-t border-borde bg-fondo px-5 pt-3" style={{ paddingBottom: Math.max(bottom, 12) }}>
      {campo}
    </View>
  );

  const listaVista = (
        <FlatList
          data={visibles}
          keyExtractor={clave}
          renderItem={renderItem}
          ListEmptyComponent={vacio}
          ListHeaderComponent={
            todos.length > 0 ? (
              <View className="mb-2 gap-4">
                <Avance hechos={todos.filter((a) => a.empacado).length} total={todos.length} />
                {grupal ? (
                  <PestanasAnimadas<Filtro>
                    opciones={[
                      { valor: 'todo', etiqueta: 'Todo' },
                      { valor: 'mio', etiqueta: 'Lo que llevo' },
                      { valor: 'pendiente', etiqueta: 'Pendiente' },
                    ]}
                    valor={filtro}
                    onCambiar={setFiltro}
                  />
                ) : null}
              </View>
            ) : undefined
          }
          contentContainerStyle={incrustado ? undefined : { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, flexGrow: 1 }}
          scrollEnabled={!incrustado}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            incrustado ? undefined : (
              <RefreshControl refreshing={refrescando} onRefresh={refrescar} colors={[colores.acento]} tintColor={colores.acento} progressBackgroundColor={colores.superficie} />
            )
          }
        />
  );

  if (incrustado) {
    return (
      <View>
        {barra}
        {listaVista}
      </View>
    );
  }

  return (
    <Fondo>
      <Encabezado titulo="Equipaje" onAtras={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        {listaVista}
        {barra}
      </KeyboardAvoidingView>
    </Fondo>
  );
}
