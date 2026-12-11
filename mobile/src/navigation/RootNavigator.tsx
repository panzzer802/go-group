import { DarkTheme, NavigationContainer, type Theme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegistroScreen } from '../screens/auth/RegistroScreen';
import { SplashScreen } from '../screens/auth/SplashScreen';
import { FormularioViajeScreen } from '../screens/home/FormularioViajeScreen';
import { UnirseScreen } from '../screens/home/UnirseScreen';
import { AdminScreen } from '../screens/admin/AdminScreen';
import { FormularioPlantillaScreen } from '../screens/admin/FormularioPlantillaScreen';
import { DetallePlantillaScreen } from '../screens/explore/DetallePlantillaScreen';
import { ConvertidorScreen } from '../screens/home/ConvertidorScreen';
import { ServidorScreen } from '../screens/profile/ServidorScreen';
import { RuletaScreen } from '../screens/home/RuletaScreen';
import { useAppStore } from '../store/appStore';
import { useAuthStore } from '../store/authStore';
import { colores } from '../theme';
import { SoloLecturaScreen } from '../screens/home/SoloLecturaScreen';
import { useNotificaciones } from '../hooks/useNotificaciones';
import { useWidget } from '../widget/useWidget';
import { navegacion, useDestinoPendiente, useEnlaces } from './destinos';
import { MainTabs } from './MainTabs';
import type { RootStackParamList } from './tipos';
import { TripStack } from './TripStack';

const Stack = createNativeStackNavigator<RootStackParamList>();

const tema: Theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colores.fondo, card: colores.superficie, border: colores.borde, primary: colores.acento, text: colores.texto },
};

/**
 * Decide el flujo según exista o no sesión:
 * - Mientras la Splash no termina → solo Splash.
 * - Sin sesión → AuthStack (Login ⇄ Registro).
 * - Con sesión → MainTabs + TripStack + modales (Crear viaje, Unirme con código).
 * Al iniciar o cerrar sesión, authStore cambia `estado` y React Navigation
 * intercambia los grupos automáticamente (no hace falta navegar a mano).
 */
export function RootNavigator() {
  const estado = useAuthStore((s) => s.estado);
  const splashTerminada = useAppStore((s) => s.splashTerminada);
  const invitado = useAuthStore((s) => s.soloLectura);
  const autenticado = estado === 'autenticado' && splashTerminada;
  useEnlaces();
  // RF-19: no en la demo (la cuenta de la demo es compartida).
  useNotificaciones(autenticado && !invitado);
  // RF-20: el widget se actualiza al abrir la app (en la demo muestra el viaje de la demo).
  useWidget(autenticado);
  useDestinoPendiente(autenticado, splashTerminada);

  return (
    <NavigationContainer ref={navegacion} theme={tema}>
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colores.fondo } }}>
        {!autenticado ? (
          <Stack.Group screenOptions={{ animation: 'fade' }}>
            {!splashTerminada && <Stack.Screen name="Splash" component={SplashScreen} />}
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Registro" component={RegistroScreen} options={{ animation: 'slide_from_right' }} />
          </Stack.Group>
        ) : (
          <Stack.Group>
            <Stack.Screen name="Main" component={MainTabs} options={{ animation: 'fade' }} />
            <Stack.Screen name="Viaje" component={TripStack} options={{ animation: 'slide_from_right' }} />
            {/* Formularios y modales: entran "desde abajo". */}
            <Stack.Screen name="FormularioViaje" component={invitado ? SoloLecturaScreen : FormularioViajeScreen} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="DetallePlantilla" component={DetallePlantillaScreen} options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="Ruleta" component={RuletaScreen} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="Convertidor" component={ConvertidorScreen} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="Admin" component={AdminScreen} options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="FormularioPlantilla" component={FormularioPlantillaScreen} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen
              name="Unirse"
              component={UnirseScreen}
              options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }}
            />
          </Stack.Group>
        )}
        {/* Con o sin sesión: en la feria la IP de la laptop puede cambiar antes de iniciar sesión. */}
        <Stack.Screen name="Servidor" component={ServidorScreen} options={{ animation: 'slide_from_right' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
