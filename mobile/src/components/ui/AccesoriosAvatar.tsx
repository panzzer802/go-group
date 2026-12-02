import { memo } from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

import { ordenarAccesorios, type ClaveAccesorio } from '../../theme';

/**
 * Accesorios del avatar (RF-03). Usan la misma retícula de 48 × 48 que AvatarAnimal (cabeza en
 * (24, 27) con radio 13), así quedan bien sobre cualquiera de los 12 animales. Colores planos,
 * igual que los animales.
 */
const OSCURO = '#0B0B0D';
const ROJO = '#E5484D';
const CAFE = '#A87437';
const CAFE_CLARO = '#C08A4B';
const AMBAR = '#F2A43A';
const GRAFITO = '#3F3F46';

const DIBUJOS: Record<ClaveAccesorio, () => React.ReactElement> = {
  gorra: () => (
    <G>
      <Path d="M12.5 17.5 A11.5 9.5 0 0 1 35.5 17.5 Z" fill={ROJO} />
      <Path d="M30 16.6 L41.5 18 Q42 20 40 20.2 L30 19.2 Z" fill={ROJO} />
      <Circle cx={24} cy={8.2} r={1.4} fill={ROJO} />
      <Line x1={12.8} y1={17.6} x2={35.2} y2={17.6} stroke={OSCURO} strokeWidth={1.2} strokeLinecap="round" />
    </G>
  ),
  sombrero: () => (
    <G>
      <Ellipse cx={24} cy={15.5} rx={17} ry={3.2} fill={CAFE_CLARO} />
      <Rect x={15.5} y={5} width={17} height={10.5} rx={3} fill={CAFE} />
      <Rect x={15.5} y={11.6} width={17} height={2.2} fill={OSCURO} />
    </G>
  ),
  audifonos: () => (
    <G>
      <Path d="M10.8 27 A13.2 14 0 0 1 37.2 27" stroke={GRAFITO} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <Rect x={7.5} y={23} width={5.5} height={10} rx={2.4} fill={GRAFITO} />
      <Rect x={35} y={23} width={5.5} height={10} rx={2.4} fill={GRAFITO} />
    </G>
  ),
  lentes: () => (
    <G>
      <Rect x={14.6} y={22.6} width={8.4} height={6.2} rx={2.4} fill={OSCURO} />
      <Rect x={25} y={22.6} width={8.4} height={6.2} rx={2.4} fill={OSCURO} />
      <Line x1={23} y1={24.4} x2={25} y2={24.4} stroke={OSCURO} strokeWidth={1.3} />
      <Line x1={16} y1={24} x2={18.5} y2={24} stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={1} strokeLinecap="round" />
    </G>
  ),
  bufanda: () => (
    <G>
      <Rect x={12} y={37.5} width={24} height={5} rx={2.5} fill={AMBAR} />
      <Rect x={27} y={40.5} width={5} height={7} rx={2} fill={AMBAR} />
      <Line x1={28} y1={45.5} x2={31} y2={45.5} stroke={OSCURO} strokeOpacity={0.35} strokeWidth={1} />
    </G>
  ),
  mono: () => (
    <G>
      <Path d="M24 41 L16.5 37.2 L16.5 44.8 Z" fill={ROJO} />
      <Path d="M24 41 L31.5 37.2 L31.5 44.8 Z" fill={ROJO} />
      <Circle cx={24} cy={41} r={2} fill={ROJO} stroke={OSCURO} strokeWidth={0.8} />
    </G>
  ),
};

/** Capa de accesorios en un cuadro de `tamano` dp, para ponerla encima de AvatarAnimal. */
export const AccesoriosAvatar = memo(function AccesoriosAvatar({ accesorios, tamano }: { accesorios: readonly string[]; tamano: number }) {
  const lista = ordenarAccesorios(accesorios);
  if (lista.length === 0) return null;
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 48 48" style={{ position: 'absolute' }} pointerEvents="none">
      {lista.map((clave) => {
        const Dibujo = DIBUJOS[clave];
        return <Dibujo key={clave} />;
      })}
    </Svg>
  );
});
