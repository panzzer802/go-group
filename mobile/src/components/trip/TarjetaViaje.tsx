import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming, Easing } from 'react-native-reanimated';

import { degradados } from '../../theme';
import type { ViajeResumen } from '../../types/dtos';
import { emojiDestino, rangoFechas } from '../../utils/formato';
import { TarjetaAnimada } from '../ui/TarjetaAnimada';
import { Texto } from '../ui/Texto';

/** Barra de progreso de la vaca: se llena animada (width 0 → avance) al aparecer. */
function BarraVaca({ avance, retraso }: { avance: number; retraso: number }) {
  const progreso = useSharedValue(0);

  useEffect(() => {
    progreso.value = withDelay(retraso, withTiming(Math.min(Math.max(avance, 0), 1), { duration: 700, easing: Easing.out(Easing.cubic) }));
  }, [avance, retraso, progreso]);

  const estilo = useAnimatedStyle(() => ({ width: `${progreso.value * 100}%` }));

  return (
    <View className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15" accessibilityLabel={`Vaca al ${Math.round(avance * 100)} %`}>
      <Animated.View style={[{ height: '100%', borderRadius: 999, overflow: 'hidden' }, estilo]}>
        <LinearGradient colors={degradados.vaca} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

interface Props {
  viaje: ViajeResumen;
  indice: number;
  onPress: () => void;
}

/** Tarjeta de "Mis viajes" (mismo diseño que el prototipo). */
export function TarjetaViaje({ viaje, indice, onPress }: Props) {
  const personas = viaje.totalMiembros;
  const retrasoBase = 150;

  return (
    <TarjetaAnimada
      indice={indice}
      retrasoBase={retrasoBase}
      onPress={onPress}
      accessibilityLabel={`Viaje ${viaje.nombre} a ${viaje.destino}`}
      className="flex-row items-center gap-3"
    >
      <View className="h-12 w-12 items-center justify-center rounded-xl bg-white/15">
        <Texto style={{ fontSize: 24, lineHeight: 30 }}>{emojiDestino(viaje.destino)}</Texto>
      </View>
      <View className="min-w-0 flex-1">
        <Texto peso="semibold" className="text-base" numberOfLines={1}>
          {viaje.nombre}
        </Texto>
        <Texto className="text-xs text-white/60" numberOfLines={1}>
          {rangoFechas(viaje.fechaInicio, viaje.fechaFin)} · {personas} {personas === 1 ? 'persona' : 'personas'} · {viaje.tipo}
        </Texto>
        {viaje.avanceVaca !== null ? <BarraVaca avance={viaje.avanceVaca} retraso={retrasoBase + indice * 120 + 350} /> : null}
      </View>
      {viaje.miRol === 'Organizador' && viaje.tipo === 'Grupal' ? (
        <View className="rounded-full bg-amber-300/20 px-2 py-0.5">
          <Texto peso="semibold" className="text-[10px] text-amber-200">
            ORG
          </Texto>
        </View>
      ) : null}
      <Texto className="text-xl text-white/40">›</Texto>
    </TarjetaAnimada>
  );
}
