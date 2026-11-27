import { Text, type TextProps } from 'react-native';

type Peso = 'regular' | 'medium' | 'semibold' | 'bold' | 'extrabold';

const CLASE_PESO: Record<Peso, string> = {
  regular: 'font-jk',
  medium: 'font-jk-medium',
  semibold: 'font-jk-semibold',
  bold: 'font-jk-bold',
  extrabold: 'font-jk-extrabold',
};

// Detecta si el className ya trae un color de texto (text-white, text-slate-800, text-white/60…).
const TIENE_COLOR = /(^|\s)text-(?!(xs|sm|base|lg|xl|\dxl|center|left|right|justify)(\s|$))/;

export interface TextoProps extends TextProps {
  className?: string;
  peso?: Peso;
}

/** Text con la tipografía Plus Jakarta Sans y color blanco por defecto. */
export function Texto({ className = '', peso = 'regular', ...props }: TextoProps) {
  const color = TIENE_COLOR.test(className) ? '' : 'text-white';
  return <Text className={`${CLASE_PESO[peso]} ${color} ${className}`} {...props} />;
}
