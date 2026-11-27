import { MotiView } from 'moti';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Fondo, Planeta, Texto } from '../../components/ui';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { transicion } from '../../theme';

const DURACION_MINIMA = 1800;

/**
 * Splash animada: el planeta empieza a girar y el logo aparece con escala + desvanecimiento.
 * Cuando pasan 1.8 s y ya se leyó la sesión guardada, se marca la Splash como terminada
 * y RootNavigator hace la transición (fade) hacia Login o hacia Inicio.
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
        <MotiView
          from={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={transicion({ type: 'spring', damping: 14, stiffness: 140 })}
        >
          <Planeta tamano={200} />
        </MotiView>

        <MotiView
          from={{ opacity: 0, scale: 0.7, translateY: 16 }}
          animate={{ opacity: 1, scale: 1, translateY: 0 }}
          transition={transicion({ type: 'spring', damping: 16, stiffness: 200, delay: 250 })}
          className="mt-10 items-center"
        >
          <Texto peso="extrabold" className="text-5xl tracking-tight">
            GO<Texto peso="extrabold" className="text-5xl text-orange-400">-</Texto>GROUP
          </Texto>
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} transition={transicion({ type: 'timing', duration: 400, delay: 650 })}>
            <Texto peso="medium" className="mt-2 text-center text-sm text-white/60">
              Viajen juntos. Las cuentas claras.
            </Texto>
          </MotiView>
        </MotiView>
      </View>
    </Fondo>
  );
}
