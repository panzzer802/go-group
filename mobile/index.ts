import { registerRootComponent } from 'expo';

import App from './App';
import { registrarTareaWidget } from './src/widget/widget';

// RF-20: tarea que dibuja el widget de Android (no hace nada en Expo Go ni en iOS).
registrarTareaWidget();

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
