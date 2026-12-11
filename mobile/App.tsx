import './global.css';
import './src/theme/interop';

import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import * as ExpoSplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AvisoConexion } from './src/components/ui';
import { RootNavigator } from './src/navigation/RootNavigator';
import { queryClient } from './src/services/queryClient';
import { useAuthStore } from './src/store/authStore';
import { useServidorStore } from './src/store/servidorStore';
import { colores, FUENTES } from './src/theme';

// La splash nativa se queda visible hasta que cargan las fuentes; después toma el control la Splash animada.
ExpoSplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const [fuentesListas, errorFuentes] = useFonts(FUENTES);
  const hidratar = useAuthStore((s) => s.hidratar);

  useEffect(() => {
    // Primero el servidor guardado (por si la sesión necesita hablar con la API) y luego la sesión.
    useServidorStore.getState().hidratar().finally(hidratar);
  }, [hidratar]);

  useEffect(() => {
    if (fuentesListas || errorFuentes) ExpoSplashScreen.hideAsync().catch(() => {});
  }, [fuentesListas, errorFuentes]);

  if (!fuentesListas && !errorFuentes) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colores.fondo }}>
      <SafeAreaProvider>
        <KeyboardProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="light" />
          <RootNavigator />
          <AvisoConexion />
        </QueryClientProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
