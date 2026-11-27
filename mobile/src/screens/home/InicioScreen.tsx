import { View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { TarjetaViaje } from '../../components/trip/TarjetaViaje';
import {
  Avatar,
  BotonAnimado,
  EstadoVacio,
  Fondo,
  Planeta,
  Presionable,
  ScrollConRefresco,
  SkeletonTarjetaViaje,
  Texto,
  TituloLetras,
} from '../../components/ui';
import { useMisViajes } from '../../hooks/useViajes';
import type { PantallaTab } from '../../navigation/tipos';
import { useAuthStore } from '../../store/authStore';
import { resortes } from '../../theme';

const TITULO = '¿A dónde vamos?';
// Los botones aparecen cuando termina el título letra por letra.
const RETRASO_BOTONES = 200 + TITULO.length * 40;

export function InicioScreen({ navigation }: PantallaTab<'Inicio'>) {
  const usuario = useAuthStore((s) => s.usuario);
  const viajes = useMisViajes();
  const primerNombre = usuario?.nombre.split(' ')[0] ?? 'viajero';

  return (
    <Fondo>
      <ScrollConRefresco onRefrescar={() => viajes.refetch()} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 130 }}>
        {/* Encabezado */}
        <Animated.View entering={FadeInDown.duration(300)} className="flex-row items-center justify-between">
          <View>
            <Texto className="text-xs text-white/50">Hola,</Texto>
            <Texto peso="semibold" className="text-base">
              {primerNombre} 👋
            </Texto>
          </View>
          <Presionable onPress={() => navigation.navigate('Perfil')} accessibilityRole="button" accessibilityLabel="Ir a mi perfil">
            <Avatar animal={usuario?.avatarAnimal} fotoUrl={usuario?.fotoUrl} tamano={42} />
          </Presionable>
        </Animated.View>

        {/* Título y planeta */}
        <View className="mt-6">
          <TituloLetras texto={TITULO} />
        </View>
        <View className="my-6 items-center">
          <Planeta tamano={176} />
        </View>

        {/* Acciones */}
        <Animated.View
          entering={FadeInDown.delay(RETRASO_BOTONES).springify().damping(resortes.entrada.damping)}
          className="flex-row gap-3"
        >
          <View className="flex-1">
            <BotonAnimado titulo="+ Crear viaje" onPress={() => navigation.navigate('FormularioViaje')} />
          </View>
          <View className="flex-1">
            <BotonAnimado titulo="Unirme con código" variante="vidrio" onPress={() => navigation.navigate('Unirse')} />
          </View>
        </Animated.View>

        {/* Mis viajes */}
        <Animated.View entering={FadeIn.delay(RETRASO_BOTONES + 100)} className="mb-3 mt-8 flex-row items-center justify-between">
          <Texto peso="semibold" className="text-sm uppercase tracking-wider text-white/60">
            Mis viajes
          </Texto>
          {viajes.data && viajes.data.length > 0 ? (
            <Texto className="text-xs text-white/40">
              {viajes.data.length} {viajes.data.length === 1 ? 'viaje' : 'viajes'}
            </Texto>
          ) : null}
        </Animated.View>

        {viajes.isPending ? (
          <View className="gap-3" accessibilityLabel="Cargando tus viajes">
            <SkeletonTarjetaViaje />
            <SkeletonTarjetaViaje />
            <SkeletonTarjetaViaje />
          </View>
        ) : viajes.isError ? (
          <EstadoVacio
            emoji="🛰️"
            titulo="No pudimos cargar tus viajes"
            descripcion={viajes.error.message}
            accion={{ titulo: 'Reintentar', onPress: () => viajes.refetch() }}
          />
        ) : viajes.data.length === 0 ? (
          <EstadoVacio
            emoji="🧳"
            titulo="Aún no tienes viajes"
            descripcion="Crea tu primer viaje o únete al de tus amigos con su código."
          />
        ) : (
          <View className="gap-3">
            {viajes.data.map((v, i) => (
              <TarjetaViaje
                key={v.id}
                viaje={v}
                indice={i}
                onPress={() => navigation.navigate('Viaje', { screen: 'DetalleViaje', params: { id: v.id } })}
              />
            ))}
          </View>
        )}
      </ScrollConRefresco>
    </Fondo>
  );
}
