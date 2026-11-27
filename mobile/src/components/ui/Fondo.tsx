import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { degradados } from '../../theme';

interface Props {
  children: ReactNode;
  /** Bordes con área segura (por defecto, arriba). */
  bordes?: Edge[];
  className?: string;
}

/** Fondo con degradado oscuro (índigo profundo → pizarra) y dos "luces" decorativas. */
export function Fondo({ children, bordes = ['top'], className = '' }: Props) {
  return (
    <View className="flex-1 bg-fondo-abajo">
      <LinearGradient colors={degradados.fondo} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-indigo-500/20" />
      <View pointerEvents="none" className="absolute -right-28 top-1/3 h-72 w-72 rounded-full bg-rose-500/10" />
      <SafeAreaView edges={bordes} className={`flex-1 ${className}`}>
        {children}
      </SafeAreaView>
    </View>
  );
}
