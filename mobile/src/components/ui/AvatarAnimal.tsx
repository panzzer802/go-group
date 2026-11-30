import { memo } from 'react';
import Svg, { Circle, Ellipse, G, Line, Path } from 'react-native-svg';

import type { ClaveAvatar } from '../../theme';

/**
 * Ilustraciones minimalistas de los 12 animales. Todas comparten la misma retícula (48 × 48):
 * cabeza centrada en (24, 27), ojos de punto a la misma altura y un color plano por animal.
 */
const OSCURO = '#0B0B0D';
const GRIS = '#52525B';
const BLANCO = '#F4F4F5';
const AMBAR = '#F2A43A';

const linea = { stroke: OSCURO, strokeWidth: 1.6, strokeLinecap: 'round' as const, fill: 'none' };

function Ojos({ y = 25.5, sep = 4.8, r = 1.4 }: { y?: number; sep?: number; r?: number }) {
  return (
    <>
      <Circle cx={24 - sep} cy={y} r={r} fill={OSCURO} />
      <Circle cx={24 + sep} cy={y} r={r} fill={OSCURO} />
    </>
  );
}

const DIBUJOS: Record<ClaveAvatar, () => React.ReactElement> = {
  panda: () => (
    <G>
      <Circle cx={14} cy={15} r={5.5} fill={GRIS} />
      <Circle cx={34} cy={15} r={5.5} fill={GRIS} />
      <Circle cx={24} cy={27} r={13} fill={BLANCO} />
      <Ellipse cx={19} cy={26} rx={3.6} ry={4.4} fill={GRIS} transform="rotate(-20 19 26)" />
      <Ellipse cx={29} cy={26} rx={3.6} ry={4.4} fill={GRIS} transform="rotate(20 29 26)" />
      <Circle cx={19.3} cy={25.6} r={1.3} fill={BLANCO} />
      <Circle cx={28.7} cy={25.6} r={1.3} fill={BLANCO} />
      <Ellipse cx={24} cy={31.5} rx={2} ry={1.4} fill={GRIS} />
    </G>
  ),
  zorro: () => (
    <G>
      <Path d="M11 10 L20 15 L13 22 Z" fill="#E07B3C" />
      <Path d="M37 10 L28 15 L35 22 Z" fill="#E07B3C" />
      <Circle cx={24} cy={27} r={13} fill="#E07B3C" />
      <Path d="M13 29 Q24 22 35 29 Q30 40 24 40 Q18 40 13 29 Z" fill={BLANCO} />
      <Ojos y={25} />
      <Circle cx={24} cy={32} r={1.8} fill={OSCURO} />
    </G>
  ),
  koala: () => (
    <G>
      <Circle cx={12.5} cy={18} r={7} fill="#9CA3AF" />
      <Circle cx={35.5} cy={18} r={7} fill="#9CA3AF" />
      <Circle cx={12.5} cy={18} r={4} fill="#E4E4E7" />
      <Circle cx={35.5} cy={18} r={4} fill="#E4E4E7" />
      <Circle cx={24} cy={27} r={12.5} fill="#9CA3AF" />
      <Ojos y={25} r={1.3} />
      <Ellipse cx={24} cy={30.5} rx={3} ry={4} fill={GRIS} />
    </G>
  ),
  leon: () => (
    <G>
      <Circle cx={24} cy={26} r={17} fill="#B7791F" />
      <Circle cx={15.5} cy={17.5} r={3.5} fill="#F2C46D" />
      <Circle cx={32.5} cy={17.5} r={3.5} fill="#F2C46D" />
      <Circle cx={24} cy={27} r={11.5} fill="#F2C46D" />
      <Ojos y={25.5} sep={4} r={1.3} />
      <Ellipse cx={24} cy={31} rx={4.5} ry={3.2} fill="#FBE3A8" />
      <Ellipse cx={24} cy={29.6} rx={1.8} ry={1.2} fill={OSCURO} />
    </G>
  ),
  rana: () => (
    <G>
      <Circle cx={16} cy={17} r={5.5} fill="#6FBF73" />
      <Circle cx={32} cy={17} r={5.5} fill="#6FBF73" />
      <Ellipse cx={24} cy={29} rx={15} ry={11} fill="#6FBF73" />
      <Circle cx={16} cy={16.5} r={3.2} fill={BLANCO} />
      <Circle cx={32} cy={16.5} r={3.2} fill={BLANCO} />
      <Circle cx={16} cy={16.5} r={1.5} fill={OSCURO} />
      <Circle cx={32} cy={16.5} r={1.5} fill={OSCURO} />
      <Path d="M17 31 Q24 36 31 31" {...linea} />
    </G>
  ),
  pinguino: () => (
    <G>
      <Circle cx={24} cy={26} r={14} fill={GRIS} />
      <Path d="M24 21 C21 16 12 17 13 26 C13.5 33 19 37 24 37 C29 37 34.5 33 35 26 C36 17 27 16 24 21 Z" fill={BLANCO} />
      <Ojos y={26} sep={4.5} />
      <Path d="M21.5 30 L26.5 30 L24 33.5 Z" fill={AMBAR} />
    </G>
  ),
  gato: () => (
    <G>
      <Path d="M12 9 L21 15 L13 21 Z" fill="#D9A066" />
      <Path d="M36 9 L27 15 L35 21 Z" fill="#D9A066" />
      <Circle cx={24} cy={27} r={13} fill="#D9A066" />
      <Ellipse cx={19} cy={25.5} rx={1.3} ry={1.9} fill={OSCURO} />
      <Ellipse cx={29} cy={25.5} rx={1.3} ry={1.9} fill={OSCURO} />
      <Path d="M22.5 30 L25.5 30 L24 31.8 Z" fill={OSCURO} />
      <G opacity={0.55}>
        <Line x1={12} y1={30} x2={19} y2={31} {...linea} strokeWidth={1} />
        <Line x1={12} y1={33} x2={19} y2={32.5} {...linea} strokeWidth={1} />
        <Line x1={36} y1={30} x2={29} y2={31} {...linea} strokeWidth={1} />
        <Line x1={36} y1={33} x2={29} y2={32.5} {...linea} strokeWidth={1} />
      </G>
    </G>
  ),
  perro: () => (
    <G>
      <Circle cx={24} cy={26} r={12} fill="#C9A27A" />
      <Ellipse cx={12.5} cy={25} rx={4.5} ry={9} fill="#8C6A4A" transform="rotate(15 12.5 25)" />
      <Ellipse cx={35.5} cy={25} rx={4.5} ry={9} fill="#8C6A4A" transform="rotate(-15 35.5 25)" />
      <Ellipse cx={24} cy={31} rx={6} ry={4.5} fill="#EAD7C0" />
      <Ojos y={24} sep={4.5} />
      <Ellipse cx={24} cy={29.3} rx={2.2} ry={1.6} fill={OSCURO} />
    </G>
  ),
  buho: () => (
    <G>
      <Path d="M12 11 L19 16 L13 19 Z" fill="#8B6F4E" />
      <Path d="M36 11 L29 16 L35 19 Z" fill="#8B6F4E" />
      <Circle cx={24} cy={27} r={13} fill="#8B6F4E" />
      <Circle cx={18.5} cy={25} r={5} fill={BLANCO} />
      <Circle cx={29.5} cy={25} r={5} fill={BLANCO} />
      <Circle cx={18.5} cy={25} r={2} fill={OSCURO} />
      <Circle cx={29.5} cy={25} r={2} fill={OSCURO} />
      <Path d="M22.5 29.5 L25.5 29.5 L24 33 Z" fill={AMBAR} />
    </G>
  ),
  tigre: () => (
    <G>
      <Circle cx={14.5} cy={16} r={4.5} fill="#E8863A" />
      <Circle cx={33.5} cy={16} r={4.5} fill="#E8863A" />
      <Circle cx={14.5} cy={16} r={2.2} fill={GRIS} />
      <Circle cx={33.5} cy={16} r={2.2} fill={GRIS} />
      <Circle cx={24} cy={27} r={13} fill="#E8863A" />
      <G {...linea} strokeWidth={1.8}>
        <Path d="M24 14.5 L24 19" />
        <Path d="M20 15.5 L21 18.5" />
        <Path d="M28 15.5 L27 18.5" />
        <Path d="M11.5 27 L15.5 27.5" />
        <Path d="M12 31 L16 30.5" />
        <Path d="M36.5 27 L32.5 27.5" />
        <Path d="M36 31 L32 30.5" />
      </G>
      <Ellipse cx={24} cy={32} rx={5.5} ry={4} fill={BLANCO} />
      <Ojos y={25} sep={4.5} r={1.3} />
      <Path d="M22.4 30 L25.6 30 L24 31.8 Z" fill={OSCURO} />
    </G>
  ),
  conejo: () => (
    <G>
      <Ellipse cx={18.5} cy={12} rx={3.6} ry={9.5} fill="#E4E4E7" />
      <Ellipse cx={29.5} cy={12} rx={3.6} ry={9.5} fill="#E4E4E7" />
      <Ellipse cx={18.5} cy={12.5} rx={1.6} ry={6.5} fill="#F2A7C3" />
      <Ellipse cx={29.5} cy={12.5} rx={1.6} ry={6.5} fill="#F2A7C3" />
      <Circle cx={24} cy={29} r={11.5} fill="#E4E4E7" />
      <Ojos y={28} sep={4} r={1.3} />
      <Path d="M22.6 31.5 L25.4 31.5 L24 33 Z" fill="#E879A6" />
    </G>
  ),
  ajolote: () => (
    <G>
      <G stroke="#E879A6" strokeWidth={2.6} strokeLinecap="round">
        <Line x1={13} y1={24} x2={6} y2={19} />
        <Line x1={12.5} y1={27.5} x2={5} y2={27.5} />
        <Line x1={13} y1={31} x2={6} y2={36} />
        <Line x1={35} y1={24} x2={42} y2={19} />
        <Line x1={35.5} y1={27.5} x2={43} y2={27.5} />
        <Line x1={35} y1={31} x2={42} y2={36} />
      </G>
      <Ellipse cx={24} cy={28} rx={13} ry={11} fill="#F2A7C3" />
      <Ojos y={26.5} sep={5.5} r={1.5} />
      <Path d="M20 31.5 Q24 34.5 28 31.5" {...linea} strokeWidth={1.5} />
    </G>
  ),
};

/** Dibujo del animal en un cuadro de `tamano` dp (sin fondo; el círculo lo pone Avatar). */
export const AvatarAnimal = memo(function AvatarAnimal({ animal, tamano }: { animal: ClaveAvatar; tamano: number }) {
  const Dibujo = DIBUJOS[animal];
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 48 48">
      <Dibujo />
    </Svg>
  );
});
