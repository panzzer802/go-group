import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { TabBarAnimada } from '../components/ui/TabBarAnimada';
import { ExplorarScreen } from '../screens/explore/ExplorarScreen';
import { InicioScreen } from '../screens/home/InicioScreen';
import { PerfilScreen } from '../screens/profile/PerfilScreen';
import { colores } from '../theme';
import type { MainTabsParamList } from './tipos';

const Tab = createBottomTabNavigator<MainTabsParamList>();

/** MainTabs: Inicio, Explorar y Perfil con la barra de pestañas animada personalizada. */
export function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <TabBarAnimada {...props} />}
      screenOptions={{ headerShown: false, animation: 'shift', sceneStyle: { backgroundColor: colores.fondo } }}
    >
      <Tab.Screen name="Inicio" component={InicioScreen} />
      <Tab.Screen name="Explorar" component={ExplorarScreen} />
      <Tab.Screen name="Perfil" component={PerfilScreen} />
    </Tab.Navigator>
  );
}
