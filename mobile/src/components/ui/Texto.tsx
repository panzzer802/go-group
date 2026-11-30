import { Text, type TextProps } from 'react-native';

import { familias, MAX_ESCALA_LETRA, tipografia, type Peso, type VarianteTexto } from '../../theme';

// Detecta si el className ya trae un color de texto (text-texto-2, text-acento, text-peligro…).
const TIENE_COLOR = /(^|\s)text-(?!(left|center|right|justify)(\s|$))/;

export interface TextoProps extends TextProps {
  className?: string;
  /** Estilo de la escala tipográfica (por defecto, cuerpo). */
  variante?: VarianteTexto;
  /** Cambia el peso que trae la variante. */
  peso?: Peso;
}

/**
 * Texto de la app: Plus Jakarta Sans con la escala tipográfica (display, título, subtítulo,
 * cuerpo, secundario y etiqueta). Color principal por defecto; secundario en "secundario" y "etiqueta".
 */
export function Texto({ className = '', variante = 'cuerpo', peso, style, ...props }: TextoProps) {
  const t = tipografia[variante];
  const colorPorDefecto = variante === 'secundario' || variante === 'etiqueta' ? 'text-texto-2' : 'text-texto';
  const color = TIENE_COLOR.test(className) ? '' : colorPorDefecto;
  return (
    <Text
      maxFontSizeMultiplier={MAX_ESCALA_LETRA}
      className={`${color} ${className}`}
      style={[
        {
          fontFamily: familias[peso ?? t.peso],
          fontSize: t.fontSize,
          lineHeight: t.lineHeight,
          letterSpacing: t.letterSpacing,
          textTransform: variante === 'etiqueta' ? 'uppercase' : 'none',
        },
        style,
      ]}
      {...props}
    />
  );
}
