import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { COLOR_ATMOSFERA, COLOR_OCEANO_OSCURO, medidasPlaneta } from './medidas';

/**
 * Respaldo estático si Skia no carga en el dispositivo (o el shader no compila): un círculo con
 * degradado radial, del MISMO tamaño que el planeta, para que la pantalla no cambie de layout.
 */
export const PlanetaRespaldo = memo(function PlanetaRespaldo({ tamano = 176 }: { tamano?: number }) {
  const { ancho, alto, cx, cy, radio } = medidasPlaneta(tamano);
  return (
    <View style={{ width: ancho, height: alto }} accessibilityRole="image" accessibilityLabel="La Tierra">
      <Svg width={ancho} height={alto}>
        <Defs>
          <RadialGradient id="respaldo" cx="38%" cy="34%" r="70%">
            <Stop offset="0" stopColor="#2563EB" />
            <Stop offset="0.6" stopColor="#1E3A8A" />
            <Stop offset="1" stopColor={COLOR_OCEANO_OSCURO} />
          </RadialGradient>
        </Defs>
        <Circle cx={cx} cy={cy} r={radio + 1.5} fill="none" stroke={COLOR_ATMOSFERA} strokeOpacity={0.25} strokeWidth={3} />
        <Circle cx={cx} cy={cy} r={radio} fill="url(#respaldo)" />
      </Svg>
    </View>
  );
});
