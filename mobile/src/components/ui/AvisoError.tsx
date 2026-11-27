import { AnimatePresence, MotiView } from 'moti';
import { useEffect } from 'react';
import Animated from 'react-native-reanimated';

import { Texto } from './Texto';
import { useTemblor } from './useTemblor';
import { transicion } from '../../theme';

interface Props {
  mensaje?: string | null;
  /** Cambia para volver a hacer temblar el aviso con el mismo mensaje. */
  sacudir?: number;
}

/**
 * Aviso con el mensaje de error de la API. Entra y sale con AnimatePresence de Moti
 * y tiembla cada vez que llega un error nuevo.
 */
export function AvisoError({ mensaje, sacudir = 0 }: Props) {
  const { temblar, estiloTemblor } = useTemblor(8);

  useEffect(() => {
    if (mensaje) temblar();
  }, [mensaje, sacudir, temblar]);

  return (
    <AnimatePresence>
      {mensaje ? (
        <MotiView
          key="aviso"
          from={{ opacity: 0, translateY: -8, scale: 0.96 }}
          animate={{ opacity: 1, translateY: 0, scale: 1 }}
          exit={{ opacity: 0, translateY: -8, scale: 0.96 }}
          transition={transicion({ type: 'timing', duration: 250 })}
        >
          <Animated.View
            style={estiloTemblor}
            className="flex-row items-center gap-3 rounded-2xl border border-rose-400/40 bg-rose-500/15 px-4 py-3"
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            <Texto className="text-lg">⚠️</Texto>
            <Texto peso="medium" className="flex-1 text-sm text-rose-100">
              {mensaje}
            </Texto>
          </Animated.View>
        </MotiView>
      ) : null}
    </AnimatePresence>
  );
}
