import { useIsFocused } from '@react-navigation/native';
import { KeyRound, Luggage, Plus, WifiOff } from '../../components/ui/iconos';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, RefreshControl, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useDerivedValue, useSharedValue } from 'react-native-reanimated';

import { BurbujaGogo } from '../../components/home/BurbujaGogo';
import { TarjetaViaje } from '../../components/trip/TarjetaViaje';
import {
  AvisoDemo, Avatar,
  BotonAnimado,
  EstadoVacio,
  Estrellas,
  Fondo,
  Planeta,
  Presionable,
  SkeletonTarjetaViaje,
  Texto,
} from '../../components/ui';
import { useMisViajes } from '../../hooks/useViajes';
import type { PantallaTab } from '../../navigation/tipos';
import { useAuthStore } from '../../store/authStore';
import { colores, entrada } from '../../theme';
import type { ViajeResumen } from '../../types/dtos';
import { proximoViaje } from '../../widget/datosWidget';

const Separador = () => <View className="h-3" />;
const clave = (v: ViajeResumen) => String(v.id);

/**
 * Inicio. Toda la pantalla es UNA FlatList (lista virtualizada): el saludo, el planeta y los
 * botones van en el encabezado, y las tarjetas (memorizadas) son los elementos.
 * - Refresco con RefreshControl nativo (corre fuera del hilo de JS).
 * - El scroll se lee con useAnimatedScrollHandler (worklet, hilo de UI) y sirve para pausar el
 *   planeta cuando sale de la vista; también se pausa si la pestaña no tiene el foco.
 */
export function InicioScreen({ navigation }: PantallaTab<'Inicio'>) {
  const usuario = useAuthStore((s) => s.usuario);
  const invitado = useAuthStore((s) => s.soloLectura);
  const viajes = useMisViajes();
  const enfocada = useIsFocused();
  const [refrescando, setRefrescando] = useState(false);
  // Mientras se gira el planeta con el dedo, la lista no se desplaza (en iOS el scroll nativo
  // reconocería el movimiento vertical a la vez). Solo cambia al empezar y al terminar el arrastre.
  const [girandoPlaneta, setGirandoPlaneta] = useState(false);
  const { width } = useWindowDimensions();
  // El dibujo mide 1.56 × el diámetro de ancho (por la órbita): el más grande que cabe, hasta 240.
  const tamanoPlaneta = Math.min(240, Math.floor(width / 1.56));
  const primerNombre = usuario?.nombre.split(' ')[0] ?? 'viajero';

  // Visibilidad del planeta, calculada en el hilo de UI.
  const scrollY = useSharedValue(0);
  const finPlaneta = useSharedValue(Number.MAX_SAFE_INTEGER);
  const alDesplazar = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const fueraDeVista = useDerivedValue(() => scrollY.value > finPlaneta.value);

  // Las tarjetas solo aparecen con desvanecimiento en la primera carga, no en cada refresco.
  const animarEntrada = useRef(true);
  useEffect(() => {
    if (viajes.data) animarEntrada.current = false;
  }, [viajes.data]);

  const { refetch } = viajes;
  const refrescar = useCallback(async () => {
    setRefrescando(true);
    try {
      await refetch();
    } finally {
      setRefrescando(false);
    }
  }, [refetch]);

  const abrir = useCallback(
    (id: number) => navigation.navigate('Viaje', { screen: 'DetalleViaje', params: { id } }),
    [navigation],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: ViajeResumen; index: number }) => (
      <Animated.View entering={animarEntrada.current ? entrada(index * 50) : undefined}>
        <TarjetaViaje viaje={item} onAbrir={abrir} />
      </Animated.View>
    ),
    [abrir],
  );

  const total = viajes.data?.length ?? 0;

  // Gogo responde sobre un viaje: el que está en curso o el próximo; si ya pasaron todos, el primero de la lista.
  const abrirAsistente = () => {
    const lista = viajes.data ?? [];
    const viaje = proximoViaje(lista) ?? lista[0];
    if (!viaje) {
      Alert.alert('Gogo necesita un viaje', 'Crea un viaje o únete con un código para preguntarle sobre tu itinerario y tus gastos.');
      return;
    }
    navigation.navigate('Viaje', { screen: 'Asistente', params: { viajeId: viaje.id } });
  };

  const encabezado = (
    <View className="pb-4 pt-2">
      <Animated.View entering={entrada()} className="flex-row items-center justify-between">
        <View>
          <Texto variante="secundario">Hola,</Texto>
          <Texto variante="subtitulo" peso="semibold">
            {primerNombre}
          </Texto>
        </View>
        <Presionable onPress={() => navigation.navigate('Perfil')} accessibilityRole="button" accessibilityLabel="Ir a mi perfil">
          <Avatar animal={usuario?.avatarAnimal} fotoUrl={usuario?.fotoUrl} accesorios={usuario?.avatarAccesorios} tamano={40} />
        </Presionable>
      </Animated.View>

      <Animated.View entering={entrada(60)} className="mt-8">
        <Texto variante="display">¿A dónde vamos?</Texto>
      </Animated.View>

      {/* El planeta usa todo el ancho (-mx-5) para que quepa más grande con la órbita del avión. */}
      <View
        className="-mx-5 my-2 items-center"
        onLayout={(e) => {
          finPlaneta.value = e.nativeEvent.layout.y + e.nativeEvent.layout.height;
        }}
      >
        <Planeta tamano={tamanoPlaneta} activo={enfocada} fueraDeVista={fueraDeVista} onArrastre={setGirandoPlaneta} />
      </View>

      <Animated.View entering={entrada(120)} className="gap-3">
        {invitado ? (
          <AvisoDemo />
        ) : (
          <>
            <BotonAnimado titulo="Crear viaje" icono={Plus} onPress={() => navigation.navigate('FormularioViaje')} />
            <BotonAnimado titulo="Unirme con código" icono={KeyRound} variante="secundario" onPress={() => navigation.navigate('Unirse')} />
          </>
        )}
      </Animated.View>

      <View className="mb-3 mt-10 flex-row items-center justify-between">
        <Texto variante="etiqueta">Mis viajes</Texto>
        {total > 0 ? <Texto variante="secundario">{total === 1 ? '1 viaje' : `${total} viajes`}</Texto> : null}
      </View>
    </View>
  );

  const vacio = viajes.isPending ? (
    <View className="gap-3" accessibilityLabel="Cargando tus viajes">
      <SkeletonTarjetaViaje />
      <SkeletonTarjetaViaje />
    </View>
  ) : viajes.isError ? (
    <EstadoVacio
      icono={WifiOff}
      titulo="No pudimos cargar tus viajes"
      descripcion={viajes.error.message}
      accion={{ titulo: 'Reintentar', onPress: () => viajes.refetch() }}
    />
  ) : (
    <EstadoVacio icono={Luggage} titulo="Aún no tienes viajes" descripcion="Crea tu primer viaje o únete al de tus amigos con su código." />
  );

  return (
    <Fondo className="bg-black">
      <Estrellas activo={enfocada} />
      <Animated.FlatList
        data={viajes.data ?? []}
        keyExtractor={clave}
        renderItem={renderItem}
        ItemSeparatorComponent={Separador}
        ListHeaderComponent={encabezado}
        ListEmptyComponent={vacio}
        onScroll={alDesplazar}
        scrollEventThrottle={16}
        scrollEnabled={!girandoPlaneta}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 }}
        initialNumToRender={6}
        windowSize={7}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={refrescar}
            colors={[colores.acento]}
            tintColor={colores.acento}
            progressBackgroundColor={colores.superficie}
          />
        }
      />
      <BurbujaGogo onAsistente={abrirAsistente} onConvertidor={() => navigation.navigate('Convertidor')} onRuleta={() => navigation.navigate('Ruleta')} />
    </Fondo>
  );
}
