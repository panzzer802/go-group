import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { degradados } from '../../theme';
import { Presionable } from './Presionable';
import { PuntosCarga } from './PuntosCarga';
import { Texto } from './Texto';

type Variante = 'principal' | 'secundario' | 'vidrio' | 'claro' | 'peligro';

interface Props {
  titulo: string;
  onPress?: () => void;
  variante?: Variante;
  cargando?: boolean;
  deshabilitado?: boolean;
  icono?: ReactNode;
  className?: string;
  /** Alto compacto para botones de encabezado. */
  compacto?: boolean;
}

const ESTILO: Record<Variante, { caja: string; texto: string; puntos: string }> = {
  principal: { caja: 'shadow-lg shadow-rose-500/40', texto: 'text-white', puntos: '#fff' },
  secundario: { caja: 'shadow-lg shadow-indigo-500/30', texto: 'text-white', puntos: '#fff' },
  vidrio: { caja: 'bg-white/10 border border-white/25', texto: 'text-white', puntos: '#fff' },
  claro: { caja: 'bg-white', texto: 'text-slate-800', puntos: '#1e293b' },
  peligro: { caja: 'bg-rose-500/15 border border-rose-400/40', texto: 'text-rose-300', puntos: '#fda4af' },
};

/**
 * Botón principal de la app: escala con resorte + háptico al presionar,
 * degradado naranja → rosa en la acción principal e indicador de carga animado.
 */
export function BotonAnimado({
  titulo,
  onPress,
  variante = 'principal',
  cargando = false,
  deshabilitado = false,
  icono,
  className = '',
  compacto = false,
}: Props) {
  const estilo = ESTILO[variante];
  const inactivo = deshabilitado || cargando;
  const conDegradado = variante === 'principal' || variante === 'secundario';

  return (
    <Presionable
      onPress={onPress}
      disabled={inactivo}
      vibrar={!inactivo}
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: inactivo, busy: cargando }}
      className={`overflow-hidden rounded-2xl ${estilo.caja} ${deshabilitado ? 'opacity-40' : ''} ${className}`}
    >
      {conDegradado && (
        <LinearGradient
          colors={variante === 'principal' ? degradados.accionPrincipal : degradados.accionSecundaria}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View className={`flex-row items-center justify-center gap-2 px-4 ${compacto ? 'h-10' : 'h-14'}`}>
        {cargando ? (
          <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(150)}>
            <PuntosCarga color={estilo.puntos} />
          </Animated.View>
        ) : (
          <>
            {icono}
            <Texto peso="bold" className={`text-base ${estilo.texto}`} numberOfLines={1}>
              {titulo}
            </Texto>
          </>
        )}
      </View>
    </Presionable>
  );
}
