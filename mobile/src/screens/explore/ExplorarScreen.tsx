import { Compass } from '../../components/ui/iconos';
import { ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { EstadoVacio, Fondo, Texto } from '../../components/ui';
import { entrada } from '../../theme';

/** Explorar (catálogo de viajes recomendados). Marcador de posición: se implementa en la semana 5. */
export function ExplorarScreen() {
  return (
    <Fondo>
      <ScrollView contentContainerClassName="px-5 pb-32 pt-4" showsVerticalScrollIndicator={false}>
        <Animated.View entering={entrada()}>
          <Texto variante="display">Explorar</Texto>
          <Texto variante="secundario" className="mt-1">
            Viajes recomendados para copiar y adaptar.
          </Texto>
        </Animated.View>

        <Animated.View entering={entrada(60)} className="mt-6">
          <EstadoVacio
            icono={Compass}
            titulo="El catálogo viene en camino"
            descripcion="Pronto podrás filtrar planes por número de personas y duración, y crear un viaje a partir de una plantilla."
          />
        </Animated.View>

        {/* Vista previa estática de cómo se verán las tarjetas del catálogo. */}
        <View className="mt-6 gap-3 opacity-50">
          {[0, 1].map((i) => (
            <View key={i} className="gap-3 rounded-xl border border-borde bg-superficie p-4">
              <View className="h-28 rounded-[10px] bg-borde" />
              <View className="h-3.5 w-3/5 rounded bg-borde" />
              <View className="h-2.5 w-2/5 rounded bg-borde" />
            </View>
          ))}
        </View>
      </ScrollView>
    </Fondo>
  );
}
