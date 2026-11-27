import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { MotiView } from 'moti';
import { cssInterop } from 'nativewind';
import Animated from 'react-native-reanimated';

/**
 * NativeWind solo traduce className en los componentes que conoce (View, Text, ScrollView…).
 * Aquí se registran los de terceros para poder usar clases de Tailwind en ellos.
 * Se importa una sola vez en App.tsx.
 */
cssInterop(LinearGradient, { className: 'style' });
cssInterop(BlurView, { className: 'style' });
cssInterop(Animated.View, { className: 'style' });
cssInterop(Animated.Text, { className: 'style' });
cssInterop(Animated.ScrollView, { className: 'style', contentContainerClassName: 'contentContainerStyle' });
cssInterop(MotiView, { className: 'style' });
