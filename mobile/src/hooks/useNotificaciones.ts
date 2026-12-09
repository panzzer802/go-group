import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as SecureStore from 'expo-secure-store';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { pushService } from '../services/pushService';
import { useAppStore, type PantallaAviso } from '../store/appStore';
import { registrarAntesDeCerrarSesion } from '../store/authStore';

const CLAVE_TOKEN = 'gogroup.push-token';

/**
 * En Expo Go (SDK 53 en adelante) no hay notificaciones push remotas en Android; tampoco en el
 * emulador. Ahí no se registra nada y la app sigue normal. El módulo se carga solo si hay soporte.
 */
const hayPush = Constants.executionEnvironment !== ExecutionEnvironment.StoreClient && Device.isDevice;
type ModuloNotificaciones = typeof import('expo-notifications');
const cargar = (): ModuloNotificaciones | null => {
  if (!hayPush) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-notifications') as ModuloNotificaciones;
  } catch {
    return null;
  }
};

const PANTALLAS: Record<string, PantallaAviso> = { pase: 'PaseLista', votacion: 'Votaciones', gasto: 'Gastos', aportacion: 'Vaca' };

/**
 * RF-19: con sesión (y no en la demo), pide permiso, obtiene el token de Expo y lo manda al backend.
 * Al tocar un aviso, abre el viaje en la pantalla del evento. Si algo falla, solo no hay avisos.
 */
export function useNotificaciones(activo: boolean) {
  const irA = useAppStore((s) => s.irA);

  // Tocar una notificación (también si abrió la app desde cerrada).
  useEffect(() => {
    const N = cargar();
    if (!N) return;
    N.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
    });
    const abrir = (r: { notification: { request: { content: { data?: Record<string, unknown> } } } } | null) => {
      const datos = r?.notification.request.content.data ?? {};
      const id = Number(datos.viajeId);
      if (id > 0) irA({ tipo: 'viaje', id, pantalla: PANTALLAS[String(datos.tipo)] });
    };
    N.getLastNotificationResponseAsync().then(abrir).catch(() => {});
    const sub = N.addNotificationResponseReceivedListener(abrir);
    return () => sub.remove();
  }, [irA]);

  useEffect(() => {
    const N = cargar();
    if (!N || !activo) return;
    let cancelado = false;
    (async () => {
      try {
        if (Platform.OS === 'android') {
          await N.setNotificationChannelAsync('default', { name: 'Avisos del viaje', importance: N.AndroidImportance.HIGH, lightColor: '#5594F7' });
        }
        const permiso = await N.getPermissionsAsync();
        const estado = permiso.granted ? permiso : await N.requestPermissionsAsync();
        if (!estado.granted || cancelado) return;
        const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
        const { data: token } = await N.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
        if (cancelado) return;
        await pushService.registrar(token);
        await SecureStore.setItemAsync(CLAVE_TOKEN, token);
      } catch {
        // Sin Firebase configurado, sin permiso o sin red: la app funciona igual, sin avisos.
      }
    })();
    // Al cerrar sesión, este celular deja de recibir los avisos de esa cuenta.
    const quitar = registrarAntesDeCerrarSesion(async () => {
      const token = await SecureStore.getItemAsync(CLAVE_TOKEN);
      if (!token) return;
      await SecureStore.deleteItemAsync(CLAVE_TOKEN);
      await pushService.quitar(token);
    });
    return () => {
      cancelado = true;
      quitar();
    };
  }, [activo]);
}
