import { memo } from 'react';
import { Alert, View } from 'react-native';

import { haptica } from '../../hooks/haptica';
import { useCerrarVotacion, useVotar } from '../../hooks/useVotaciones';
import { colores, TRAZO_ICONO } from '../../theme';
import type { Votacion } from '../../types/dtos';
import { BotonAnimado, Presionable, Texto } from '../ui';
import { Check, Dices, Lock, LockOpen, Trophy } from '../ui/iconos';

/** Opciones con más votos (más de una = empate). Vacío si nadie votó. */
export function ganadoras(v: Votacion) {
  const max = Math.max(0, ...v.opciones.map((o) => o.votos));
  return max === 0 ? [] : v.opciones.filter((o) => o.votos === max);
}

/** Barra estática de resultados: ancho en porcentaje, sin animar el layout. */
function Barra({ fraccion, destacada }: { fraccion: number; destacada: boolean }) {
  return (
    <View className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-borde">
      <View style={{ width: `${Math.round(fraccion * 100)}%` }} className={`h-full rounded-full ${destacada ? 'bg-acento' : 'bg-texto-3'}`} />
    </View>
  );
}

/**
 * Votación (RF-12). Mientras está abierta y no has votado, tocas una opción para votar (con
 * confirmación: el voto no se puede cambiar). Después ves los resultados. El organizador la cierra.
 */
export const TarjetaVotacion = memo(function TarjetaVotacion({
  v,
  soyOrganizador,
  onRuleta,
}: {
  v: Votacion;
  soyOrganizador: boolean;
  onRuleta: (opciones: string[]) => void;
}) {
  const votar = useVotar(v.viajeId);
  const cerrar = useCerrarVotacion(v.viajeId);
  const yaVote = v.miVotoOpcionId !== null;
  const puedeVotar = v.abierta && !yaVote;
  const mostrarResultados = !puedeVotar;
  const top = ganadoras(v);
  const empate = !v.abierta && top.length > 1;

  const confirmarVoto = (opcionId: number, texto: string) => {
    haptica.seleccion();
    Alert.alert('Confirmar voto', `Votarás por "${texto}". No podrás cambiarlo.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Votar',
        onPress: () =>
          votar.mutate(
            { votacionId: v.id, opcionId },
            {
              onSuccess: () => haptica.exito(),
              onError: (e) => {
                haptica.error();
                Alert.alert('No se pudo votar', e.message);
              },
            },
          ),
      },
    ]);
  };

  const confirmarCierre = () => {
    haptica.aviso();
    Alert.alert('Cerrar votación', 'Ya nadie podrá votar y se mostrará el resultado final.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cerrar',
        style: 'destructive',
        onPress: () =>
          cerrar.mutate(v.id, {
            onSuccess: () => haptica.exito(),
            onError: (e) => Alert.alert('No se pudo cerrar', e.message),
          }),
      },
    ]);
  };

  return (
    <View className="gap-3 rounded-xl border border-borde bg-superficie p-4">
      <View className="flex-row items-start gap-2">
        <Texto variante="subtitulo" className="flex-1">
          {v.pregunta}
        </Texto>
        <View className="flex-row items-center gap-1 pt-0.5">
          {v.abierta ? <LockOpen size={14} color={colores.exito} strokeWidth={TRAZO_ICONO} /> : <Lock size={14} color={colores.texto3} strokeWidth={TRAZO_ICONO} />}
          <Texto variante="secundario" className={v.abierta ? 'text-exito' : 'text-texto-3'}>
            {v.abierta ? 'Abierta' : 'Cerrada'}
          </Texto>
        </View>
      </View>

      <View className="gap-2" accessibilityRole={puedeVotar ? 'radiogroup' : undefined}>
        {v.opciones.map((o) => {
          const mia = v.miVotoOpcionId === o.id;
          const gana = !v.abierta && top.some((t) => t.id === o.id);
          const fraccion = v.totalVotos > 0 ? o.votos / v.totalVotos : 0;
          const contenido = (
            <>
              <View className="flex-row items-center gap-2">
                {mia ? <Check size={16} color={colores.acento} strokeWidth={2.25} /> : null}
                {gana ? <Trophy size={16} color={colores.acento} strokeWidth={TRAZO_ICONO} /> : null}
                <Texto className={`flex-1 ${mia || gana ? 'text-acento' : ''}`} numberOfLines={2}>
                  {o.texto}
                </Texto>
                {mostrarResultados ? (
                  <Texto variante="secundario">{o.votos === 1 ? '1 voto' : `${o.votos} votos`}</Texto>
                ) : null}
              </View>
              {mostrarResultados ? <Barra fraccion={fraccion} destacada={mia || gana} /> : null}
            </>
          );
          return puedeVotar ? (
            <Presionable
              key={o.id}
              onPress={() => confirmarVoto(o.id, o.texto)}
              disabled={votar.isPending}
              accessibilityRole="radio"
              accessibilityLabel={`Votar por ${o.texto}`}
              className="rounded-lg border border-borde px-3 py-3"
            >
              {contenido}
            </Presionable>
          ) : (
            <View key={o.id} className="px-1 py-1" accessibilityLabel={`${o.texto}: ${o.votos} votos${mia ? ', tu voto' : ''}`}>
              {contenido}
            </View>
          );
        })}
      </View>

      <Texto variante="secundario" className="text-texto-3">
        {v.totalVotos} de {v.totalIntegrantes} votaron · creada por {v.creadaPorNombre.split(' ')[0]}
        {empate ? ' · empate' : ''}
      </Texto>

      {empate ? (
        <BotonAnimado titulo="Desempatar con la ruleta" icono={Dices} variante="secundario" compacto onPress={() => onRuleta(top.map((t) => t.texto))} />
      ) : null}
      {v.abierta && soyOrganizador ? (
        <BotonAnimado titulo="Cerrar votación" icono={Lock} variante="secundario" compacto onPress={confirmarCierre} cargando={cerrar.isPending} />
      ) : null}
    </View>
  );
});
