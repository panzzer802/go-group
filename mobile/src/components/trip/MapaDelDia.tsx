import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { colores, familias, TRAZO_ICONO } from '../../theme';
import type { Actividad } from '../../types/dtos';
import { ESTILO_MAPA_OSCURO, ordenarPorHora, puntoDe, regionDe, tieneUbicacion, type ActividadUbicada } from '../../utils/mapa';
import { pesos } from '../../utils/formato';
import { BotonAnimado, EstadoVacio, Presionable, Texto } from '../ui';
import { MapPinOff, MessageSquare, X } from '../ui/iconos';

/** Si el mapa nativo falla (sin servicios de Google, por ejemplo), la pestaña sigue funcionando. */
export class LimiteMapa extends Component<{ children: ReactNode; onFalla: () => void }, { fallo: boolean }> {
  state = { fallo: false };
  static getDerivedStateFromError() {
    return { fallo: true };
  }
  componentDidCatch() {
    this.props.onFalla();
  }
  render() {
    return this.state.fallo ? null : this.props.children;
  }
}

/** Marcador redondo con el número de la parada. */
function Numero({ n, elegido }: { n: number; elegido: boolean }) {
  const lado = elegido ? 36 : 30;
  return (
    <View
      style={{
        width: lado,
        height: lado,
        borderRadius: lado / 2,
        backgroundColor: elegido ? colores.acento : colores.acentoBoton,
        borderWidth: 2,
        borderColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text allowFontScaling={false} style={{ color: '#FFFFFF', fontFamily: familias.semibold, fontSize: elegido ? 15 : 13 }}>
        {n}
      </Text>
    </View>
  );
}

function Detalle({ a, n, onCerrar, onNotas }: { a: ActividadUbicada; n: number; onCerrar: () => void; onNotas: () => void }) {
  return (
    <Animated.View style={{ backgroundColor: colores.superficie }} entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)} className="mt-3 rounded-xl border border-borde p-4">
      <View className="flex-row items-start gap-3">
        <Numero n={n} elegido={false} />
        <View className="min-w-0 flex-1">
          <Texto variante="secundario" className="text-acento">
            {a.horaInicio ? a.horaInicio.slice(0, 5) : 'Sin hora'}
          </Texto>
          <Texto peso="semibold">{a.titulo}</Texto>
          {a.lugar ? <Texto variante="secundario">{a.lugar}</Texto> : null}
          {a.costoEstimado != null ? <Texto variante="secundario">{pesos(a.costoEstimado)}</Texto> : null}
        </View>
        <Presionable onPress={onCerrar} accessibilityRole="button" accessibilityLabel="Cerrar" className="items-center">
          <X size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
        </Presionable>
      </View>
      {a.descripcion ? (
        <Texto variante="secundario" className="mt-2" numberOfLines={3}>
          {a.descripcion}
        </Texto>
      ) : null}
      <BotonAnimado
        titulo={a.totalNotas === 1 ? 'Ver 1 nota' : a.totalNotas ? `Ver ${a.totalNotas} notas` : 'Notas'}
        icono={MessageSquare}
        variante="secundario"
        compacto
        onPress={onNotas}
        className="mt-3"
      />
    </Animated.View>
  );
}

interface Props {
  actividades: Actividad[];
  onNotas: (a: Actividad) => void;
}

/**
 * Mapa del día (RF-18): marcadores numerados en el orden de la hora, una línea que los une y, al tocar
 * uno, la actividad debajo. Las actividades sin ubicación se listan aparte ("Sin ubicación").
 */
export function MapaDelDia({ actividades, onNotas }: Props) {
  const mapa = useRef<MapView>(null);
  const ordenadas = useMemo(() => ordenarPorHora(actividades), [actividades]);
  const ubicadas = useMemo(() => ordenadas.filter(tieneUbicacion), [ordenadas]);
  const sinUbicacion = useMemo(() => ordenadas.filter((a) => !tieneUbicacion(a)), [ordenadas]);
  const puntos = useMemo(() => ubicadas.map(puntoDe), [ubicadas]);
  const [elegida, setElegida] = useState<number | null>(null);
  // Android dibuja los marcadores personalizados como imagen: se redibujan un momento tras cada cambio.
  const [redibujar, setRedibujar] = useState(true);
  const claveDia = ubicadas.map((a) => `${a.id}:${a.latitud}:${a.longitud}`).join('|');

  useEffect(() => {
    setRedibujar(true);
    const t = setTimeout(() => setRedibujar(false), 700);
    return () => clearTimeout(t);
  }, [claveDia, elegida]);

  const encuadrar = () => {
    if (puntos.length === 1) mapa.current?.animateToRegion(regionDe(puntos[0]), 300);
    else if (puntos.length > 1) mapa.current?.fitToCoordinates(puntos, { edgePadding: { top: 60, right: 60, bottom: 60, left: 60 }, animated: true });
  };
  useEffect(() => {
    setElegida(null);
    const t = setTimeout(encuadrar, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claveDia]);

  const indice = ubicadas.findIndex((a) => a.id === elegida);

  return (
    <View>
      {ubicadas.length === 0 ? (
        <EstadoVacio
          icono={MapPinOff}
          titulo="Ninguna actividad de este día tiene ubicación"
          descripcion="Edita una actividad y elige su ubicación para verla en el mapa."
        />
      ) : (
        <>
          <View
            className="overflow-hidden rounded-xl border border-borde"
            style={{ height: 320 }}
            accessibilityLabel={`Mapa del día con ${ubicadas.length} ${ubicadas.length === 1 ? 'actividad' : 'actividades'}`}
          >
            <MapView
              ref={mapa}
              style={{ flex: 1 }}
              initialRegion={regionDe(puntos[0], 0.05)}
              onMapReady={encuadrar}
              onPress={() => setElegida(null)}
              customMapStyle={Platform.OS === 'android' ? ESTILO_MAPA_OSCURO : undefined}
              userInterfaceStyle="dark"
              toolbarEnabled={false}
              loadingEnabled
              loadingBackgroundColor={colores.superficie}
              loadingIndicatorColor={colores.acento}
            >
              {puntos.length > 1 ? <Polyline coordinates={puntos} strokeColor={colores.acento} strokeWidth={3} lineDashPattern={[8, 6]} /> : null}
              {ubicadas.map((a, i) => (
                <Marker
                  key={a.id}
                  coordinate={puntoDe(a)}
                  anchor={{ x: 0.5, y: 0.5 }}
                  tracksViewChanges={redibujar}
                  zIndex={a.id === elegida ? 10 : i}
                  onPress={(e) => {
                    e.stopPropagation();
                    setElegida(a.id);
                  }}
                  accessibilityLabel={`${i + 1}. ${a.titulo}`}
                >
                  <Numero n={i + 1} elegido={a.id === elegida} />
                </Marker>
              ))}
            </MapView>
          </View>
          {indice >= 0 ? (
            <Detalle a={ubicadas[indice]} n={indice + 1} onCerrar={() => setElegida(null)} onNotas={() => onNotas(ubicadas[indice])} />
          ) : (
            <Texto variante="secundario" className="mt-2 text-center">
              Toca un número para ver la actividad.
            </Texto>
          )}
        </>
      )}

      {sinUbicacion.length > 0 ? (
        <View className="mt-5">
          <Texto variante="etiqueta" className="mb-1">
            Sin ubicación · {sinUbicacion.length}
          </Texto>
          {sinUbicacion.map((a) => (
            <View key={a.id} className="flex-row gap-3 border-b border-borde py-3">
              <Texto peso="semibold" className="w-12 text-texto-3">
                {a.horaInicio ? a.horaInicio.slice(0, 5) : '--:--'}
              </Texto>
              <Texto className="flex-1" numberOfLines={2}>
                {a.titulo}
              </Texto>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
