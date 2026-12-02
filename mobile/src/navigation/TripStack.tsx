import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { BalanceScreen } from '../screens/trip/BalanceScreen';
import { DetalleViajeScreen } from '../screens/trip/DetalleViajeScreen';
import { FormularioGastoScreen } from '../screens/trip/FormularioGastoScreen';
import { FormularioVotacionScreen } from '../screens/trip/FormularioVotacionScreen';
import { GastosScreen } from '../screens/trip/GastosScreen';
import { NotasScreen } from '../screens/trip/NotasScreen';
import { VotacionesScreen } from '../screens/trip/VotacionesScreen';
import type { TripStackParamList } from './tipos';

const Stack = createNativeStackNavigator<TripStackParamList>();

/** TripStack: todas las pantallas dentro de un viaje (detalle, notas, gastos y balance). */
export function TripStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: '#020617' } }}>
      <Stack.Screen name="DetalleViaje" component={DetalleViajeScreen} />
      <Stack.Screen name="Gastos" component={GastosScreen} />
      <Stack.Screen name="FormularioGasto" component={FormularioGastoScreen} options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="Balance" component={BalanceScreen} />
      <Stack.Screen name="Votaciones" component={VotacionesScreen} />
      <Stack.Screen name="FormularioVotacion" component={FormularioVotacionScreen} options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen
        name="Notas"
        component={NotasScreen}
        options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }}
      />
    </Stack.Navigator>
  );
}
