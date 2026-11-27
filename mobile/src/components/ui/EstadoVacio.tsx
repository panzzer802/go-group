import { MotiView } from 'moti';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { BotonAnimado } from './BotonAnimado';
import { Texto } from './Texto';
import { transicion } from '../../theme';

interface Props {
  emoji: string;
  titulo: string;
  descripcion?: string;
  accion?: { titulo: string; onPress: () => void };
}

/**
 * Estado vacío o de error: ilustración (emoji grande sobre un círculo de vidrio) que flota
 * suavemente con Moti (from/animate + loop), equivalente a motion.div con repeat: Infinity.
 */
export function EstadoVacio({ emoji, titulo, descripcion, accion }: Props) {
  const reducir = useReducedMotion();

  return (
    <MotiView
      from={{ opacity: 0, translateY: 12 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={transicion({ type: 'timing', duration: 350 })}
      className="items-center rounded-3xl border border-white/10 bg-white/5 px-6 py-8"
    >
      <View className="mb-4 h-24 w-24 items-center justify-center rounded-full bg-white/10">
        <MotiView
          from={{ translateY: 0, rotate: '-4deg' }}
          animate={reducir ? undefined : { translateY: -8, rotate: '4deg' }}
          transition={transicion({ type: 'timing', duration: 1600, loop: true, repeatReverse: true })}
        >
          <Texto style={{ fontSize: 48, lineHeight: 60 }}>{emoji}</Texto>
        </MotiView>
      </View>
      <Texto peso="bold" className="text-center text-lg">
        {titulo}
      </Texto>
      {descripcion ? <Texto className="mt-1 text-center text-sm text-white/60">{descripcion}</Texto> : null}
      {accion ? <BotonAnimado titulo={accion.titulo} onPress={accion.onPress} variante="vidrio" compacto className="mt-5 px-2" /> : null}
    </MotiView>
  );
}
