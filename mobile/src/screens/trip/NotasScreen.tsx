import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, TextInput, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { BotonAnimado, HojaInferior, Presionable, Skeleton, Texto } from '../../components/ui';
import { Trash2 } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useCrearNota, useEliminarNota, useNotas } from '../../hooks/useItinerario';
import type { PantallaViaje } from '../../navigation/tipos';
import { useAuthStore } from '../../store/authStore';
import { colores, familias, MAX_ESCALA_LETRA, TRAZO_ICONO } from '../../theme';
import type { FiltroNotas, Nota } from '../../types/dtos';
import { fallaDePantalla } from '../../utils/errores';

const clave = (n: Nota) => String(n.id);

function horaDeNota(fechaCreacion: string): string {
  // La API manda UTC; si viniera sin zona se marca como UTC para mostrar la hora local.
  const iso = fechaCreacion.endsWith('Z') ? fechaCreacion : `${fechaCreacion}Z`;
  return format(new Date(iso), 'd MMM, HH:mm', { locale: es });
}

/**
 * Hoja inferior con las notas de una actividad o de un día del viaje (RF-08), visibles para todo
 * el grupo. En un viaje individual no se muestra el autor (siempre eres tú).
 */
export function NotasScreen({ navigation, route }: PantallaViaje<'Notas'>) {
  const { viajeId, actividadId, fecha, titulo, miRol, grupal } = route.params;
  const filtro = useMemo<FiltroNotas>(() => (actividadId !== undefined ? { actividadId } : { fecha: fecha! }), [actividadId, fecha]);
  const usuario = useAuthStore((s) => s.usuario);
  const notas = useNotas(viajeId, filtro);
  const crear = useCrearNota(viajeId, filtro);
  const eliminar = useEliminarNota(viajeId, filtro);
  const [texto, setTexto] = useState('');
  const [error, setError] = useState<string | null>(null);

  const enviar = () => {
    const contenido = texto.trim();
    if (!contenido) return;
    crear.mutate(contenido, {
      onSuccess: () => {
        haptica.exito();
        setTexto('');
      },
      onError: (e) => setError(e.message),
    });
  };

  const confirmarEliminar = useCallback((id: number) => {
    haptica.aviso();
    Alert.alert('Eliminar nota', 'Esta nota se borrará para todos.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => eliminar.mutate(id, { onError: (e) => Alert.alert('No se pudo eliminar', e.message) }),
      },
    ]);
  }, [eliminar]);

  const renderItem = useCallback(
    ({ item: n }: { item: Nota }) => {
      const puedeBorrar = miRol === 'Organizador' || n.usuarioId === usuario?.id;
      return (
        <Animated.View layout={LinearTransition} entering={FadeIn.duration(200)} className="flex-row gap-3 border-b border-borde py-3">
          <View className="min-w-0 flex-1">
            <Texto>{n.contenido}</Texto>
            <Texto variante="secundario" className="mt-1 text-texto-3">
              {grupal ? `${n.usuarioNombre.split(' ')[0]} · ` : ''}
              {horaDeNota(n.fechaCreacion)}
            </Texto>
          </View>
          {puedeBorrar ? (
            <Presionable onPress={() => confirmarEliminar(n.id)} accessibilityRole="button" accessibilityLabel="Eliminar nota" className="items-center p-1">
              <Trash2 size={18} color={colores.peligro} strokeWidth={TRAZO_ICONO} />
            </Presionable>
          ) : null}
        </Animated.View>
      );
    },
    [miRol, usuario?.id, grupal, confirmarEliminar],
  );

  return (
    <HojaInferior onCerrada={() => navigation.goBack()}>
      <Texto variante="titulo" numberOfLines={2}>
        {actividadId !== undefined ? 'Notas' : 'Notas del día'}
      </Texto>
      <Texto variante="secundario" className="mb-4 mt-1" numberOfLines={1}>
        {titulo}
      </Texto>

      {notas.isPending ? (
        <View className="gap-2" accessibilityLabel="Cargando las notas">
          <Skeleton alto={48} redondeo={12} />
          <Skeleton alto={48} redondeo={12} />
        </View>
      ) : fallaDePantalla(notas) ? (
        <View className="gap-2">
          <Texto variante="secundario" className="text-peligro">
            {notas.error.message}
          </Texto>
          <BotonAnimado titulo="Reintentar" variante="secundario" compacto onPress={() => notas.refetch()} />
        </View>
      ) : (
        <FlatList
          data={notas.data}
          keyExtractor={clave}
          renderItem={renderItem}
          style={{ maxHeight: 320, flexGrow: 0, flexShrink: 1 }}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Texto variante="secundario">
              {actividadId !== undefined ? 'Todavía no hay notas. Escribe la primera.' : 'Sin notas para este día. Úsalas para recordatorios generales.'}
            </Texto>
          }
        />
      )}

      <TextInput
        value={texto}
        onChangeText={(t) => {
          setTexto(t);
          setError(null);
        }}
        placeholder="Escribe una nota"
        placeholderTextColor={colores.texto3}
        selectionColor={colores.acento}
        cursorColor={colores.acento}
        maxLength={500}
        multiline
        maxFontSizeMultiplier={MAX_ESCALA_LETRA}
        accessibilityLabel="Nueva nota"
        className="mt-4 min-h-[48px] rounded-xl border border-borde bg-fondo px-4 py-3"
        style={{ fontFamily: familias.regular, fontSize: 15, color: colores.texto }}
      />
      {error ? (
        <Texto variante="secundario" className="mt-2 text-peligro">
          {error}
        </Texto>
      ) : null}
      <BotonAnimado titulo="Agregar nota" onPress={enviar} deshabilitado={!texto.trim()} cargando={crear.isPending} className="mt-3" />
    </HojaInferior>
  );
}
