import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { DatosWidget } from './datosWidget';
import { WidgetProximoViaje } from './WidgetProximoViaje';

export const NOMBRE_WIDGET = 'ProximoViaje';
const CLAVE = 'gogroup.widget';

interface Guardado {
  conSesion: boolean;
  datos: DatosWidget | null;
}

/**
 * El módulo nativo del widget solo existe en el APK de Android. En Expo Go o en iOS no se carga
 * (importarlo ahí cerraría la app) y todo lo de este archivo no hace nada.
 */
export const HAY_WIDGET = Platform.OS === 'android' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
type Modulo = typeof import('react-native-android-widget');
const modulo = (): Modulo | null => {
  if (!HAY_WIDGET) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('react-native-android-widget') as Modulo;
  } catch {
    return null;
  }
};

async function leer(): Promise<Guardado> {
  try {
    const crudo = await SecureStore.getItemAsync(CLAVE);
    if (crudo) return JSON.parse(crudo) as Guardado;
  } catch {
    // Datos dañados o sin almacenamiento: se muestra el estado sin sesión.
  }
  return { conSesion: false, datos: null };
}

/** Guarda lo que debe mostrar el widget y lo vuelve a dibujar (si hay alguno en la pantalla de inicio). */
export async function actualizarWidget(conSesion: boolean, datos: DatosWidget | null) {
  const m = modulo();
  if (!m) return;
  try {
    await SecureStore.setItemAsync(CLAVE, JSON.stringify({ conSesion, datos } satisfies Guardado));
    await m.requestWidgetUpdate({ widgetName: NOMBRE_WIDGET, renderWidget: () => <WidgetProximoViaje conSesion={conSesion} datos={datos} /> });
  } catch {
    // El widget es un extra: si falla, la app sigue normal.
  }
}

/**
 * Se registra en index.ts. Android llama a esta tarea cuando se agrega el widget, cada 30 minutos y al
 * cambiar su tamaño; se dibuja con lo último que guardó la app (sin red ni sesión en ese momento).
 */
export function registrarTareaWidget() {
  const m = modulo();
  if (!m) return;
  m.registerWidgetTaskHandler(async ({ widgetAction, renderWidget }) => {
    if (widgetAction === 'WIDGET_DELETED' || widgetAction === 'WIDGET_CLICK') return;
    const { conSesion, datos } = await leer();
    renderWidget(<WidgetProximoViaje conSesion={conSesion} datos={datos} />);
  });
}
