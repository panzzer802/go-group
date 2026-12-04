import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api } from '../../services/api';
import { useConexionStore } from '../../store/conexionStore';
import { colores, TRAZO_ICONO } from '../../theme';
import { WifiOff } from './iconos';
import { Presionable } from './Presionable';
import { Texto } from './Texto';

const REINTENTO_MS = 8000;

/**
 * Aviso flotante "Sin conexión · Reintentar". Los datos que ya estaban en pantalla se quedan.
 * Reintenta solo cada 8 s; en cuanto el servidor responde, actualiza lo que está a la vista.
 */
export function AvisoConexion() {
  const sinConexion = useConexionStore((s) => s.sinConexion);
  const { bottom } = useSafeAreaInsets();
  const qc = useQueryClient();
  const [probando, setProbando] = useState(false);

  const reintentar = useCallback(async () => {
    setProbando(true);
    // Cualquier respuesta (aunque sea 401) significa que hay conexión: lo anota el interceptor.
    await api.get('/usuarios/me', { timeout: 6000 }).catch(() => {});
    setProbando(false);
    if (!useConexionStore.getState().sinConexion) await qc.refetchQueries({ type: 'active' });
  }, [qc]);

  useEffect(() => {
    if (!sinConexion) return;
    const t = setInterval(reintentar, REINTENTO_MS);
    return () => clearInterval(t);
  }, [sinConexion, reintentar]);

  if (!sinConexion) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: bottom + 76, alignItems: 'center' }}>
      <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} accessibilityLiveRegion="polite">
        <Presionable
          onPress={reintentar}
          disabled={probando}
          accessibilityRole="button"
          accessibilityLabel="Sin conexión. Toca para reintentar."
          className="h-12 flex-row items-center gap-2 rounded-full border border-borde bg-superficie px-5"
        >
          <WifiOff size={18} color={colores.peligro} strokeWidth={TRAZO_ICONO} />
          <Texto>Sin conexión ·</Texto>
          <Texto peso="semibold" className="text-acento">
            {probando ? 'Reintentando…' : 'Reintentar'}
          </Texto>
        </Presionable>
      </Animated.View>
    </View>
  );
}
