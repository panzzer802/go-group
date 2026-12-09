import { FlexWidget, TextWidget } from 'react-native-android-widget';

import type { DatosWidget } from './datosWidget';

// Mismos colores que la app (tema oscuro). El widget no puede usar NativeWind ni lucide.
const FONDO = '#141417';
const BORDE = '#26262B';
const TEXTO = '#F4F4F5';
const TEXTO_2 = '#A1A1AA';
const ACENTO = '#5594F7';

/** Estado sin datos: sin sesión o sin viajes próximos. */
function Mensaje({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      accessibilityLabel={`GO-GROUP. ${titulo}. ${texto}`}
      style={{ height: 'match_parent', width: 'match_parent', backgroundColor: FONDO, borderRadius: 20, borderWidth: 1, borderColor: BORDE, padding: 16, justifyContent: 'center' }}
    >
      <TextWidget text="GO-GROUP" style={{ fontSize: 11, color: ACENTO, fontWeight: '600', letterSpacing: 0.08 }} />
      <TextWidget text={titulo} style={{ fontSize: 16, color: TEXTO, fontWeight: '600', marginTop: 6 }} maxLines={1} truncate="END" />
      <TextWidget text={texto} style={{ fontSize: 13, color: TEXTO_2, marginTop: 2 }} maxLines={2} truncate="END" />
    </FlexWidget>
  );
}

/**
 * Widget de la pantalla de inicio (RF-20): el próximo viaje (o el que está en curso) y su siguiente
 * actividad. Al tocarlo se abre la app. Lo dibuja Android, por eso solo usa los componentes del widget.
 */
export function WidgetProximoViaje({ datos, conSesion }: { datos: DatosWidget | null; conSesion: boolean }) {
  if (!conSesion) return <Mensaje titulo="Sin sesión" texto="Abre GO-GROUP e inicia sesión para ver tu próximo viaje." />;
  if (!datos) return <Mensaje titulo="Sin viajes próximos" texto="Crea un viaje o únete a uno con su código." />;

  return (
    <FlexWidget
      clickAction="OPEN_APP"
      accessibilityLabel={`GO-GROUP. ${datos.viaje}, ${datos.cuando}. ${datos.siguiente ? `Siguiente: ${datos.siguienteDia}, ${datos.siguiente}` : 'Sin actividades próximas'}`}
      style={{ height: 'match_parent', width: 'match_parent', backgroundColor: FONDO, borderRadius: 20, borderWidth: 1, borderColor: BORDE, padding: 16, justifyContent: 'space-between' }}
    >
      <FlexWidget style={{ width: 'match_parent' }}>
        <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', justifyContent: 'space-between', alignItems: 'center' }}>
          <TextWidget text="GO-GROUP" style={{ fontSize: 11, color: ACENTO, fontWeight: '600', letterSpacing: 0.08 }} />
          <TextWidget text={datos.cuando} style={{ fontSize: 12, color: TEXTO_2 }} maxLines={1} />
        </FlexWidget>
        <TextWidget text={datos.viaje} style={{ fontSize: 17, color: TEXTO, fontWeight: '600', marginTop: 6 }} maxLines={1} truncate="END" />
        <TextWidget text={datos.destino} style={{ fontSize: 13, color: TEXTO_2 }} maxLines={1} truncate="END" />
      </FlexWidget>

      <FlexWidget style={{ width: 'match_parent', borderTopWidth: 1, borderTopColor: BORDE, paddingTop: 8, marginTop: 8 }}>
        {datos.siguiente ? (
          <>
            <TextWidget text={`Siguiente · ${datos.siguienteDia}`} style={{ fontSize: 11, color: TEXTO_2 }} />
            <TextWidget text={datos.siguiente} style={{ fontSize: 14, color: TEXTO, marginTop: 2 }} maxLines={1} truncate="END" />
          </>
        ) : (
          <TextWidget text="Sin actividades próximas en el itinerario" style={{ fontSize: 13, color: TEXTO_2 }} maxLines={1} truncate="END" />
        )}
      </FlexWidget>
    </FlexWidget>
  );
}
