import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { familias, resortes } from '../../theme';

interface Props {
  texto: string;
  /** Retraso antes de la primera letra (delayChildren). */
  retraso?: number;
  /** Separación entre letras (staggerChildren, en ms). */
  paso?: number;
  tamano?: number;
}

/**
 * Título que aparece letra por letra con resorte (equivale a staggerChildren: 0.04 del prototipo).
 * Cada letra es un Animated.Text con una animación de entrada FadeInDown.springify() y su propio retraso.
 * Reanimated omite estas animaciones automáticamente si el sistema tiene "Reducir movimiento".
 */
export function TituloLetras({ texto, retraso = 200, paso = 40, tamano = 30 }: Props) {
  // Se separa por palabras para que el salto de línea no corte una palabra a la mitad.
  const palabras = texto.split(' ');
  let indice = 0;

  return (
    <View className="flex-row flex-wrap justify-center" accessibilityRole="header" accessibilityLabel={texto}>
      {palabras.map((palabra, p) => (
        <View key={p} className="flex-row" style={{ marginRight: p < palabras.length - 1 ? tamano * 0.28 : 0 }}>
          {palabra.split('').map((letra) => {
            const i = indice++;
            return (
              <Animated.Text
                key={i}
                entering={FadeInDown.delay(retraso + i * paso)
                  .springify()
                  .damping(resortes.entrada.damping)
                  .stiffness(resortes.entrada.stiffness)}
                style={{ fontFamily: familias.extrabold, fontSize: tamano, color: '#fff', letterSpacing: -0.5 }}
              >
                {letra}
              </Animated.Text>
            );
          })}
        </View>
      ))}
    </View>
  );
}
