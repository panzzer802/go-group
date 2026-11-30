import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Fondo, Planeta, Texto } from '../../components/ui';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { Logo } from './Logo';

const DURACION_MINIMA = 1800;

/**
 * Splash: la Tierra aparece y empieza a girar con el avión en órbita; el logo entra con un
 * desvanecimiento y un desplazamiento corto. Cuando pasan 1.8 s y ya se leyó la sesión guardada,
 * se marca la Splash como terminada y RootNavigator hace la transición hacia Login o hacia Inicio.
 */
export function SplashScreen() {
  const estado = useAuthStore((s) => s.estado);
  const terminarSplash = useAppStore((s) => s.terminarSplash);
  const [tiempoCumplido, setTiempoCumplido] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setTiempoCumplido(true), DURACION_MINIMA);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (tiempoCumplido && estado !== 'cargando') terminarSplash();
  }, [tiempoCumplido, estado, terminarSplash]);

  return (
    <Fondo bordes={['top', 'bottom']}>
      <View className="flex-1 items-center justify-center">
        <Animated.View entering={FadeIn.duration(400)}>
          <Planeta tamano={190} />
        </Animated.View>
        <Animated.View entering={FadeInDown.duration(400).delay(200)} className="mt-8 items-center">
          <Logo grande />
          <Texto variante="secundario" className="mt-2 text-center">
            Viajen juntos. Las cuentas claras.
          </Texto>
        </Animated.View>
      </View>
    </Fondo>
  );
}
