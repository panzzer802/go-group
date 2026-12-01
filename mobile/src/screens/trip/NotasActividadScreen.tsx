import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useState } from 'react';
import { Alert, ScrollView, TextInput, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { BotonAnimado, HojaInferior, Presionable, Skeleton, Texto } from '../../components/ui';
import { Trash2 } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useCrearNota, useEliminarNota, useNotas } from '../../hooks/useItinerario';
import type { PantallaViaje } from '../../navigation/tipos';
import { useAuthStore } from '../../store/authStore';
import { colores, familias, MAX_ESCALA_LETRA, TRAZO_ICONO } from '../../theme';

/** Hoja inferior con las notas de una actividad (RF-08). */
export function NotasActividadScreen({ navigation, route }: PantallaViaje<'NotasActividad'>) {
  const { viajeId, actividadId, titulo, miRol } = route.params;
  const usuario = useAuthStore((s) => s.usuario);
  const notas = useNotas(viajeId, actividadId);
  const crear = useCrearNota(viajeId, actividadId);
  const eliminar = useEliminarNota(viajeId, actividadId);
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

  const confirmarEliminar = (id: number) => {
    haptica.aviso();
    Alert.alert('Eliminar nota', 'Esta nota se borrará para todos.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => eliminar.mutate(id, { onError: (e) => Alert.alert('No se pudo eliminar', e.message) }),
      },
    ]);
  };

  return (
    <HojaInferior onCerrada={() => navigation.goBack()}>
      <Texto variante="titulo" numberOfLines={2}>
        Notas
      </Texto>
      <Texto variante="secundario" className="mb-4 mt-1" numberOfLines={1}>
        {titulo}
      </Texto>

      <ScrollView style={{ maxHeight: 320 }} keyboardShouldPersistTaps="handled">
        {notas.isPending ? (
          <View className="gap-2">
            <Skeleton alto={48} redondeo={12} />
            <Skeleton alto={48} redondeo={12} />
          </View>
        ) : notas.isError ? (
          <Texto variante="secundario" className="text-peligro">
            {notas.error.message}
          </Texto>
        ) : notas.data.length === 0 ? (
          <Texto variante="secundario">Todavía no hay notas. Escribe la primera.</Texto>
        ) : (
          notas.data.map((n) => {
            const puedeBorrar = miRol === 'Organizador' || n.usuarioId === usuario?.id;
            return (
              <Animated.View key={n.id} layout={LinearTransition} entering={FadeIn.duration(200)} className="flex-row gap-3 border-b border-borde py-3">
                <View className="min-w-0 flex-1">
                  <Texto>{n.contenido}</Texto>
                  <Texto variante="secundario" className="mt-1 text-texto-3">
                    {n.usuarioNombre.split(' ')[0]} · {format(new Date(n.fechaCreacion.endsWith('Z') ? n.fechaCreacion : `${n.fechaCreacion}Z`), "d MMM, HH:mm", { locale: es })}
                  </Texto>
                </View>
                {puedeBorrar ? (
                  <Presionable onPress={() => confirmarEliminar(n.id)} accessibilityRole="button" accessibilityLabel="Eliminar nota" className="p-1">
                    <Trash2 size={18} color={colores.peligro} strokeWidth={TRAZO_ICONO} />
                  </Presionable>
                ) : null}
              </Animated.View>
            );
          })
        )}
      </ScrollView>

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
