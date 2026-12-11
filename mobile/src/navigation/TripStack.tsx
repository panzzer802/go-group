import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { ArticuloEquipajeScreen } from '../screens/trip/ArticuloEquipajeScreen';
import { CompartirScreen } from '../screens/trip/CompartirScreen';
import { AsistenteScreen } from '../screens/trip/AsistenteScreen';
import { BalanceScreen } from '../screens/trip/BalanceScreen';
import { ComprobanteScreen } from '../screens/trip/ComprobanteScreen';
import { DetalleViajeScreen } from '../screens/trip/DetalleViajeScreen';
import { EquipajeScreen } from '../screens/trip/EquipajeScreen';
import { FormularioAportacionScreen } from '../screens/trip/FormularioAportacionScreen';
import { FormularioGastoScreen } from '../screens/trip/FormularioGastoScreen';
import { FormularioVotacionScreen } from '../screens/trip/FormularioVotacionScreen';
import { GastosScreen } from '../screens/trip/GastosScreen';
import { ItinerarioIAScreen } from '../screens/trip/ItinerarioIAScreen';
import { NotasScreen } from '../screens/trip/NotasScreen';
import { PaseListaScreen } from '../screens/trip/PaseListaScreen';
import { SelectorUbicacionScreen } from '../screens/trip/SelectorUbicacionScreen';
import { VacaScreen } from '../screens/trip/VacaScreen';
import { VotacionesScreen } from '../screens/trip/VotacionesScreen';
import { SoloLecturaScreen } from '../screens/home/SoloLecturaScreen';
import { useAuthStore } from '../store/authStore';
import { colores } from '../theme';
import type { TripStackParamList } from './tipos';

const Stack = createNativeStackNavigator<TripStackParamList>();

/** TripStack: todas las pantallas dentro de un viaje (detalle, notas, gastos, balance, equipaje…). */
export function TripStack() {
  const invitado = useAuthStore((s) => s.soloLectura);
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: colores.fondo } }}>
      <Stack.Screen name="DetalleViaje" component={DetalleViajeScreen} />
      <Stack.Screen name="Gastos" component={GastosScreen} />
      <Stack.Screen name="FormularioGasto" component={invitado ? SoloLecturaScreen : FormularioGastoScreen} options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="Balance" component={BalanceScreen} />
      <Stack.Screen name="Votaciones" component={VotacionesScreen} />
      <Stack.Screen name="FormularioVotacion" component={invitado ? SoloLecturaScreen : FormularioVotacionScreen} options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="Vaca" component={VacaScreen} />
      <Stack.Screen name="FormularioAportacion" component={invitado ? SoloLecturaScreen : FormularioAportacionScreen} options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="Comprobante" component={ComprobanteScreen} options={{ animation: 'fade' }} />
      <Stack.Screen name="PaseLista" component={PaseListaScreen} />
      <Stack.Screen name="Equipaje" component={EquipajeScreen} />
      <Stack.Screen name="SelectorUbicacion" component={SelectorUbicacionScreen} options={{ animation: 'slide_from_bottom' }} />
      {/* En la demo, la misma pantalla muestra la invitación a crear cuenta (no gasta saldo de la IA). */}
      <Stack.Screen name="ItinerarioIA" component={ItinerarioIAScreen} options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="Asistente" component={AsistenteScreen} />
      <Stack.Screen
        name="ArticuloEquipaje"
        component={ArticuloEquipajeScreen}
        options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }}
      />
      <Stack.Screen
        name="Compartir"
        component={CompartirScreen}
        options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }}
      />
      <Stack.Screen
        name="Notas"
        component={NotasScreen}
        options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }}
      />
    </Stack.Navigator>
  );
}
