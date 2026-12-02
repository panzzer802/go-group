import { useMemo, useState } from 'react';
import { ActivityIndicator, Image, View } from 'react-native';

import { Encabezado, EstadoVacio, Fondo } from '../../components/ui';
import { Receipt } from '../../components/ui/iconos';
import type { PantallaViaje } from '../../navigation/tipos';
import { fuenteComprobante } from '../../services/grupoService';
import { colores } from '../../theme';

/** Comprobante de una aportación a pantalla completa. La imagen se pide con el JWT (solo integrantes). */
export function ComprobanteScreen({ navigation, route }: PantallaViaje<'Comprobante'>) {
  const { ruta, titulo } = route.params;
  const fuente = useMemo(() => fuenteComprobante(ruta), [ruta]);
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando');
  // Cambiar la key vuelve a montar la imagen: solo se usa al reintentar.
  const [intento, setIntento] = useState(0);

  return (
    <Fondo>
      <Encabezado titulo={titulo} tipoAtras="cerrar" onAtras={() => navigation.goBack()} />
      <View className="flex-1 items-center justify-center px-5 pb-8">
        {estado === 'error' ? (
          <EstadoVacio
            icono={Receipt}
            titulo="No se pudo abrir el comprobante"
            descripcion="Revisa tu conexión e inténtalo de nuevo."
            accion={{
              titulo: 'Reintentar',
              onPress: () => {
                setEstado('cargando');
                setIntento((n) => n + 1);
              },
            }}
          />
        ) : (
          <>
            <Image
              key={intento}
              source={fuente}
              style={{ width: '100%', height: '100%' }}
              resizeMode="contain"
              onLoad={() => setEstado('listo')}
              onError={() => setEstado('error')}
              accessibilityLabel={`Comprobante: ${titulo}`}
            />
            {estado === 'cargando' ? <ActivityIndicator color={colores.acento} style={{ position: 'absolute' }} /> : null}
          </>
        )}
      </View>
    </Fondo>
  );
}
