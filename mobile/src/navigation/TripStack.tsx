import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { BalanceScreen } from '../screens/trip/BalanceScreen';
import { DetalleViajeScreen } from '../screens/trip/DetalleViajeScreen';
import { FormularioGastoScreen } from '../screens/trip/FormularioGastoScreen';
import { GastosScreen } from '../screens/trip/GastosScreen';
import { NotasActividadScreen } from '../screens/trip/NotasActividadScreen';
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
      <Stack.Screen
        name="NotasActividad"
        component={NotasActividadScreen}
        options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }}
      />
    </Stack.Navigator>
  );
}
