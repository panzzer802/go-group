import { cssInterop } from 'nativewind';
import { KeyboardAvoidingView, KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Animated from 'react-native-reanimated';

/**
 * NativeWind solo traduce className en los componentes que conoce (View, Text, ScrollView…).
 * Aquí se registran los animados de Reanimated para poder usar clases de Tailwind en ellos.
 * Se importa una sola vez en App.tsx.
 */
cssInterop(Animated.View, { className: 'style' });
cssInterop(Animated.Text, { className: 'style' });
cssInterop(Animated.ScrollView, { className: 'style', contentContainerClassName: 'contentContainerStyle' });

// Formularios: el scroll que sigue al campo enfocado y la vista que se recorre con el teclado.
cssInterop(KeyboardAwareScrollView, { className: 'style', contentContainerClassName: 'contentContainerStyle' });
cssInterop(KeyboardAvoidingView, { className: 'style' });
