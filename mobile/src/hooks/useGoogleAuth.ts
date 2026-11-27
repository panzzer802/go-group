import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';
import { Platform } from 'react-native';

WebBrowser.maybeCompleteAuthSession();

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || undefined;
const androidClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || undefined;
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || undefined;

/** El botón de Google solo se habilita si existe el client ID de la plataforma actual. */
export const GOOGLE_CONFIGURADO = Boolean(
  Platform.select({ android: androidClientId, ios: iosClientId, default: webClientId }),
);

/**
 * Obtiene el id_token de Google con expo-auth-session. El backend lo valida con
 * Google.Apis.Auth y responde con nuestro propio JWT.
 */
export function useGoogleAuth(alObtenerIdToken: (idToken: string) => void) {
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    // Se pasan valores de relleno cuando no hay configuración para que el hook no truene;
    // en ese caso el botón queda deshabilitado y nunca se llama a promptAsync.
    webClientId: webClientId ?? 'sin-configurar',
    androidClientId: androidClientId ?? 'sin-configurar',
    iosClientId: iosClientId ?? 'sin-configurar',
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.params.id_token;
      if (idToken) alObtenerIdToken(idToken);
    }
  }, [response, alObtenerIdToken]);

  return {
    disponible: GOOGLE_CONFIGURADO && Boolean(request),
    iniciar: () => promptAsync(),
    respuesta: response,
  };
}
