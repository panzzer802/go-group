import { CircleAlert } from './iconos';
import { useEffect } from 'react';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { colores, TRAZO_ICONO } from '../../theme';
import { Texto } from './Texto';
import { useTemblor } from './useTemblor';

interface Props {
  mensaje?: string | null;
  /** Cambia para volver a hacer temblar el aviso con el mismo mensaje. */
  sacudir?: number;
}

/**
 * Aviso con el mensaje de error de la API: aparece y desaparece con un desvanecimiento
 * y tiembla cada vez que llega un error nuevo (feedback, no decoración).
 */
export function AvisoError({ mensaje, sacudir = 0 }: Props) {
  const { temblar, estiloTemblor } = useTemblor(6);

  useEffect(() => {
    if (mensaje) temblar();
  }, [mensaje, sacudir, temblar]);

  if (!mensaje) return null;

  return (
    <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)}>
      <Animated.View
        style={estiloTemblor}
        className="flex-row items-start gap-3 rounded-xl border border-peligro/40 bg-peligro/10 px-3.5 py-3"
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        <CircleAlert size={18} color={colores.peligro} strokeWidth={TRAZO_ICONO} style={{ marginTop: 2 }} />
        <Texto className="flex-1 text-texto">{mensaje}</Texto>
      </Animated.View>
    </Animated.View>
  );
}
