import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { DetalleViajeScreen } from '../screens/trip/DetalleViajeScreen';
import type { TripStackParamList } from './tipos';

const Stack = createNativeStackNavigator<TripStackParamList>();

/** TripStack: todas las pantallas dentro de un viaje (esta semana, solo el detalle). */
export function TripStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: '#020617' } }}>
      <Stack.Screen name="DetalleViaje" component={DetalleViajeScreen} />
    </Stack.Navigator>
  );
}
