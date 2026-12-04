import qrcode from 'qrcode-generator';
import { memo, useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/** Margen blanco que pide el estándar QR (en módulos). */
const MARGEN = 4;

/** Código QR en SVG. Siempre oscuro sobre blanco: invertido, muchas cámaras no lo leen. */
export const CodigoQr = memo(function CodigoQr({ texto, tamano, etiqueta }: { texto: string; tamano: number; etiqueta: string }) {
  const { ruta, lado } = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(texto);
    qr.make();
    const n = qr.getModuleCount();
    let d = '';
    for (let f = 0; f < n; f++) for (let c = 0; c < n; c++) if (qr.isDark(f, c)) d += `M${c + MARGEN} ${f + MARGEN}h1v1h-1z`;
    return { ruta: d, lado: n + MARGEN * 2 };
  }, [texto]);

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={etiqueta} style={{ backgroundColor: '#FFFFFF', borderRadius: 12, overflow: 'hidden', alignSelf: 'center' }}>
      <Svg width={tamano} height={tamano} viewBox={`0 0 ${lado} ${lado}`}>
        <Path d={ruta} fill="#000000" />
      </Svg>
    </View>
  );
});
