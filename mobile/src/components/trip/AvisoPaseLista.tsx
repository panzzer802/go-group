import { Alert, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { haptica } from '../../hooks/haptica';
import { useConfirmarPase, usePaseActivo } from '../../hooks/useGrupo';
import { colores, TRAZO_ICONO } from '../../theme';
import { BotonAnimado, Texto } from '../ui';
import { Hand, Megaphone } from '../ui/iconos';

/**
 * Aviso en el detalle del viaje cuando hay un pase de lista vigente y aún no confirmas.
 * Se consulta cada 15 s solo mientras el detalle está a la vista. Entra y sale con un
 * desvanecimiento (tiene propósito: llamar la atención sin mover el resto del contenido).
 */
export function AvisoPaseLista({ viajeId }: { viajeId: number }) {
  const pase = usePaseActivo(viajeId, { cadaMs: 15000 });
  const confirmar = useConfirmarPase(viajeId);
  const p = pase.data;
  if (!p || p.yoConfirme) return null;

  return (
    <Animated.View style={{ backgroundColor: 'rgba(85,148,247,0.10)' }} entering={FadeIn.duration(250)} exiting={FadeOut.duration(200)} className="mt-4 gap-3 rounded-xl border border-acento/40 p-4">
      <View className="flex-row items-center gap-2">
        <Megaphone size={18} color={colores.acento} strokeWidth={TRAZO_ICONO} />
        <Texto variante="etiqueta" className="text-acento">
          Pase de lista
        </Texto>
      </View>
      <Texto variante="subtitulo">{p.mensaje}</Texto>
      <BotonAnimado
        titulo="Estoy aquí"
        icono={Hand}
        compacto
        cargando={confirmar.isPending}
        onPress={() =>
          confirmar.mutate(p.id, {
            onSuccess: () => haptica.exito(),
            onError: (e) => Alert.alert('No se pudo confirmar', e.message),
          })
        }
      />
    </Animated.View>
  );
}
