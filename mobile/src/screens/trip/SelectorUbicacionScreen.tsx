import * as Network from 'expo-network';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Keyboard, Platform, TextInput, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LimiteMapa } from '../../components/trip/MapaDelDia';
import { BotonAnimado, Encabezado, Fondo, Presionable, Texto } from '../../components/ui';
import { CloudOff, MapPin, Search, Trash2 } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useActividades, useBuscarLugares } from '../../hooks/useItinerario';
import { useViaje } from '../../hooks/useViajes';
import type { PantallaViaje } from '../../navigation/tipos';
import { useAppStore } from '../../store/appStore';
import { colores, familias, MAX_ESCALA_LETRA, TRAZO_ICONO } from '../../theme';
import type { Lugar } from '../../types/dtos';
import { ESTILO_MAPA_OSCURO, MAPAS_DISPONIBLES, puntoDe, REGION_MEXICO, regionDe, tieneUbicacion, type Punto } from '../../utils/mapa';

/** El texto deja de cambiar 600 ms antes de buscar (Nominatim admite 1 búsqueda por segundo). */
function useRetrasado(valor: string, ms = 600) {
  const [v, setV] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setV(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return v;
}

/**
 * Elegir la ubicación de una actividad (RF-18): buscar el lugar por nombre o tocar el mapa para poner
 * o ajustar el punto. La ubicación es opcional; el resultado regresa al formulario por appStore.
 */
export function SelectorUbicacionScreen({ navigation, route }: PantallaViaje<'SelectorUbicacion'>) {
  const { viajeId, latitud, longitud, lugar } = route.params;
  const { bottom } = useSafeAreaInsets();
  const elegirUbicacion = useAppStore((s) => s.elegirUbicacion);
  const viaje = useViaje(viajeId);
  const actividades = useActividades(viajeId);
  const red = Network.useNetworkState();
  const sinInternet = red.isConnected === false || red.isInternetReachable === false;
  const mapa = useRef<MapView>(null);
  const [falloMapa, setFalloMapa] = useState(!MAPAS_DISPONIBLES);

  const inicial = latitud != null && longitud != null ? { latitude: latitud, longitude: longitud } : null;
  const [punto, setPunto] = useState<Punto | null>(inicial);
  const [nombre, setNombre] = useState<string | null>(inicial ? (lugar ?? null) : null);
  const [texto, setTexto] = useState('');
  const [mostrarResultados, setMostrarResultados] = useState(false);
  const busqueda = useRetrasado(texto.trim());
  const destino = viaje.data?.destino;
  const lugares = useBuscarLugares(busqueda, destino);

  // Dónde abrir el mapa: el punto, si no las actividades ya ubicadas del viaje, si no el destino.
  const ubicadas = useMemo(() => (actividades.data ?? []).filter(tieneUbicacion), [actividades.data]);
  const centroDestino = useBuscarLugares(!inicial && ubicadas.length === 0 && destino ? destino : '', undefined);
  const yaCentrado = useRef(false);
  useEffect(() => {
    if (yaCentrado.current || inicial) return;
    const p = ubicadas[0] ? puntoDe(ubicadas[0]) : centroDestino.data?.[0] ? { latitude: centroDestino.data[0].latitud, longitude: centroDestino.data[0].longitud } : null;
    if (!p) return;
    yaCentrado.current = true;
    mapa.current?.animateToRegion(regionDe(p, 0.06), 400);
  }, [ubicadas, centroDestino.data, inicial]);

  const elegirLugar = (l: Lugar) => {
    haptica.seleccion();
    Keyboard.dismiss();
    const p = { latitude: l.latitud, longitude: l.longitud };
    setPunto(p);
    setNombre(l.nombre);
    setMostrarResultados(false);
    mapa.current?.animateToRegion(regionDe(p, 0.01), 400);
  };

  const ponerPunto = (p: Punto) => {
    haptica.seleccion();
    Keyboard.dismiss();
    setMostrarResultados(false);
    setPunto(p);
    // Tocar el mapa ajusta el punto; el nombre que se haya elegido se conserva.
  };

  const usar = () => {
    if (!punto) return;
    haptica.exito();
    elegirUbicacion({ latitud: Number(punto.latitude.toFixed(6)), longitud: Number(punto.longitude.toFixed(6)), nombre });
    navigation.goBack();
  };

  const quitar = () => {
    haptica.aviso();
    elegirUbicacion({ latitud: null, longitud: null, nombre: null });
    navigation.goBack();
  };

  const listaVisible = mostrarResultados && busqueda.length >= 3;

  return (
    <Fondo>
      <Encabezado titulo="Ubicación" tipoAtras="cerrar" onAtras={() => navigation.goBack()} />
      <View className="px-5 pb-3">
        <View className="h-12 flex-row items-center gap-2 rounded-xl border border-borde bg-superficie px-3">
          <Search size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
          <TextInput
            value={texto}
            onChangeText={(t) => {
              setTexto(t);
              setMostrarResultados(true);
            }}
            onFocus={() => setMostrarResultados(true)}
            placeholder={destino ? `Buscar en ${destino.split(',')[0]}` : 'Buscar un lugar'}
            placeholderTextColor={colores.texto3}
            selectionColor={colores.acento}
            cursorColor={colores.acento}
            returnKeyType="search"
            maxLength={100}
            maxFontSizeMultiplier={MAX_ESCALA_LETRA}
            accessibilityLabel="Buscar un lugar por nombre"
            className="flex-1"
            style={{ fontFamily: familias.regular, fontSize: 15, color: colores.texto }}
          />
        </View>
        {sinInternet ? (
          <View className="mt-2 flex-row items-center gap-2">
            <CloudOff size={16} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
            <Texto variante="secundario" className="flex-1">
              Sin internet: el mapa y la búsqueda no están disponibles.
            </Texto>
          </View>
        ) : null}
      </View>

      <View className="flex-1">
        {falloMapa ? (
          <View className="flex-1 items-center justify-center px-8">
            <Texto variante="secundario" className="text-center">
              El mapa no está disponible en este celular. Puedes buscar el lugar por nombre.
            </Texto>
          </View>
        ) : (
          <LimiteMapa onFalla={() => setFalloMapa(true)}>
            <MapView
              ref={mapa}
              style={{ flex: 1 }}
              initialRegion={inicial ? regionDe(inicial, 0.01) : REGION_MEXICO}
              onPress={(e) => ponerPunto(e.nativeEvent.coordinate)}
              onPoiClick={(e) => {
                ponerPunto(e.nativeEvent.coordinate);
                setNombre(e.nativeEvent.name);
              }}
              customMapStyle={Platform.OS === 'android' ? ESTILO_MAPA_OSCURO : undefined}
              userInterfaceStyle="dark"
              toolbarEnabled={false}
              loadingEnabled
              loadingBackgroundColor={colores.superficie}
              loadingIndicatorColor={colores.acento}
            >
              {punto ? <Marker coordinate={punto} draggable onDragEnd={(e) => ponerPunto(e.nativeEvent.coordinate)} pinColor={colores.acentoBoton} /> : null}
            </MapView>
          </LimiteMapa>
        )}

        {listaVisible ? (
          <Animated.View style={{ backgroundColor: colores.superficie }} entering={FadeIn.duration(150)} exiting={FadeOut.duration(120)} className="absolute left-5 right-5 top-0 rounded-xl border border-borde">
            {lugares.isFetching || busqueda !== texto.trim() ? (
              <Texto variante="secundario" className="p-4">
                Buscando…
              </Texto>
            ) : lugares.isError ? (
              <Texto variante="secundario" className="p-4 text-peligro">
                {lugares.error.message}
              </Texto>
            ) : (lugares.data ?? []).length === 0 ? (
              <Texto variante="secundario" className="p-4">
                No se encontró "{busqueda}". Prueba con otro nombre o toca el mapa.
              </Texto>
            ) : (
              <FlatList
                data={lugares.data}
                keyExtractor={(l, i) => `${l.latitud},${l.longitud},${i}`}
                keyboardShouldPersistTaps="handled"
                style={{ maxHeight: 280 }}
                renderItem={({ item: l, index }) => (
                  <Presionable
                    onPress={() => elegirLugar(l)}
                    accessibilityRole="button"
                    accessibilityLabel={`${l.nombre}, ${l.direccion}`}
                    className={`flex-row items-center gap-3 px-4 py-3 ${index > 0 ? 'border-t border-borde' : ''}`}
                  >
                    <MapPin size={18} color={colores.acento} strokeWidth={TRAZO_ICONO} />
                    <View className="min-w-0 flex-1">
                      <Texto numberOfLines={1}>{l.nombre}</Texto>
                      <Texto variante="secundario" numberOfLines={1}>
                        {l.direccion}
                      </Texto>
                    </View>
                  </Presionable>
                )}
              />
            )}
          </Animated.View>
        ) : null}
      </View>

      <View className="gap-3 border-t border-borde bg-fondo px-5 pt-3" style={{ paddingBottom: Math.max(bottom, 12) }}>
        <Texto variante="secundario" numberOfLines={2}>
          {punto
            ? `${nombre ?? 'Punto elegido en el mapa'} · ${punto.latitude.toFixed(5)}, ${punto.longitude.toFixed(5)}`
            : 'Busca un lugar o toca el mapa para marcar el punto.'}
        </Texto>
        <BotonAnimado titulo="Usar esta ubicación" icono={MapPin} onPress={usar} deshabilitado={!punto} />
        {inicial ? <BotonAnimado titulo="Quitar ubicación" icono={Trash2} variante="peligro" onPress={quitar} /> : null}
      </View>
    </Fondo>
  );
}
