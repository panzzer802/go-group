import { ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { EstadoVacio, Fondo, Skeleton, Texto } from '../../components/ui';
import { entradaCascada } from '../../theme';

/** Explorar (catálogo de viajes recomendados). Marcador de posición: se implementa en la semana 5. */
export function ExplorarScreen() {
  return (
    <Fondo>
      <ScrollView contentContainerClassName="px-5 pb-32 pt-3">
        <Animated.View entering={entradaCascada(0)}>
          <Texto peso="extrabold" className="text-3xl">
            Explorar
          </Texto>
          <Texto className="mt-1 text-sm text-white/60">Viajes recomendados para copiar y adaptar.</Texto>
        </Animated.View>

        <Animated.View entering={entradaCascada(1)} className="mt-6">
          <EstadoVacio
            emoji="🧭"
            titulo="El catálogo viene en camino"
            descripcion="Pronto podrás filtrar planes por número de personas y duración, y crear un viaje a partir de una plantilla."
          />
        </Animated.View>

        <Animated.View entering={entradaCascada(2)} className="mt-6 gap-3 opacity-60">
          {[0, 1].map((i) => (
            <View key={i} className="gap-3 rounded-3xl border border-white/10 bg-white/5 p-3">
              <Skeleton alto={120} redondeo={18} />
              <Skeleton alto={14} ancho="60%" />
              <Skeleton alto={10} ancho="40%" />
            </View>
          ))}
        </Animated.View>
      </ScrollView>
    </Fondo>
  );
}
