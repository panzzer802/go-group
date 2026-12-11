import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, ScrollView, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BotonIcono, Encabezado, EstadoVacio, Fondo, Presionable, Skeleton, Texto, useCrearCuenta } from '../../components/ui';
import { Gogo, NOMBRE_MASCOTA } from '../../components/ui/Gogo';
import { MessageCircleQuestion, SendHorizontal } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { usePreguntarAsistente, useUsosIA } from '../../hooks/useIA';
import { useMisViajes, useViaje } from '../../hooks/useViajes';
import type { PantallaViaje } from '../../navigation/tipos';
import { useAuthStore } from '../../store/authStore';
import { colores, familias, MAX_ESCALA_LETRA, TRAZO_ICONO } from '../../theme';

const SUGERENCIAS_GRUPO = ['¿Qué hacemos mañana?', '¿Cuánto llevamos gastado?', '¿Quién debe dinero?', '¿Qué notas hay para hoy?'];
const SUGERENCIAS_SOLO = ['¿Qué hago mañana?', '¿Cuánto llevo gastado?', '¿Me alcanza el presupuesto?', '¿Qué notas hay para hoy?'];

interface Consulta {
  id: number;
  pregunta: string;
  respuesta: string;
}

/** Una pregunta con su respuesta. */
function Tarjeta({ c }: { c: Consulta }) {
  return (
    <Animated.View style={{ backgroundColor: colores.superficie }} entering={FadeInDown.duration(250)} className="mb-4 rounded-xl border border-borde p-4">
      <Texto peso="medium">{c.pregunta}</Texto>
      <View className="mt-3 flex-row gap-3">
        <Gogo tamano={30} />
        <View className="flex-1">
          <Texto variante="secundario" peso="semibold" className="text-acento">
            {NOMBRE_MASCOTA}
          </Texto>
          <Texto className="mt-0.5 text-texto-2" selectable>
            {c.respuesta}
          </Texto>
        </View>
      </View>
    </Animated.View>
  );
}

/**
 * Asistente del viaje (RF-24): preguntas y respuestas sobre el itinerario, los gastos y las notas.
 * No es un chat de grupo: cada pregunta es independiente, solo la ve quien pregunta y no se guarda.
 */
export function AsistenteScreen({ navigation, route }: PantallaViaje<'Asistente'>) {
  const { viajeId } = route.params;
  const { bottom } = useSafeAreaInsets();
  const invitado = useAuthStore((s) => s.soloLectura);
  const crearCuenta = useCrearCuenta();
  const viaje = useViaje(viajeId);
  const usos = useUsosIA(!invitado);
  const preguntar = usePreguntarAsistente(viajeId);
  // Se abre desde la burbuja de Inicio con el viaje en curso o el próximo: aquí se puede cambiar.
  const misViajes = useMisViajes();
  const otrosViajes = misViajes.data ?? [];
  const [texto, setTexto] = useState('');
  const [consultas, setConsultas] = useState<Consulta[]>([]);

  const u = usos.data;
  const bloqueado = !!u && (!u.disponible || u.restantesAsistente === 0);
  const grupal = viaje.data?.tipo === 'Grupal';

  const enviar = (pregunta = texto) => {
    const q = pregunta.trim();
    if (q.length < 3 || preguntar.isPending || bloqueado) return;
    haptica.seleccion();
    preguntar.mutate(q, {
      onSuccess: (r) => {
        haptica.exito();
        setTexto('');
        setConsultas((l) => [{ id: Date.now(), pregunta: r.pregunta, respuesta: r.respuesta }, ...l]);
      },
      onError: () => haptica.error(),
    });
  };

  if (invitado) {
    return (
      <Fondo>
        <Encabezado titulo="" tipoAtras="cerrar" onAtras={() => navigation.goBack()} />
        <View className="flex-1 justify-center px-5 pb-20">
          <EstadoVacio
            icono={MessageCircleQuestion}
            titulo="El asistente no está disponible en la demo"
            descripcion="Crea tu cuenta gratis para preguntarle a la IA sobre tu itinerario, tus gastos y tus notas."
            accion={{ titulo: 'Crear mi cuenta', onPress: crearCuenta }}
          />
        </View>
      </Fondo>
    );
  }

  const aviso = !u
    ? ' '
    : !u.disponible
      ? 'La IA no está configurada en el servidor por ahora.'
      : u.restantesAsistente === 0
        ? `Ya usaste tus ${u.limiteDiario} preguntas de hoy. Vuelve mañana.`
        : `Te quedan ${u.restantesAsistente} de ${u.limiteDiario} preguntas hoy. Solo tú ves las respuestas.`;

  return (
    <Fondo>
      <Encabezado titulo={NOMBRE_MASCOTA} onAtras={() => navigation.goBack()} />
      {otrosViajes.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="max-h-12 flex-grow-0" contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingBottom: 8 }}>
          {otrosViajes.map((v) => {
            const activo = v.id === viajeId;
            return (
              <Presionable
                key={v.id}
                onPress={() => {
                  if (activo || preguntar.isPending) return;
                  haptica.seleccion();
                  setConsultas([]);
                  preguntar.reset();
                  navigation.setParams({ viajeId: v.id });
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: activo }}
                accessibilityLabel={`Preguntar sobre ${v.nombre}`}
                className={`h-9 justify-center rounded-full border px-4 ${activo ? 'border-acento bg-acento/10' : 'border-borde'}`}
              >
                <Texto variante="secundario" className={activo ? 'text-acento' : ''} numberOfLines={1}>
                  {v.nombre}
                </Texto>
              </Presionable>
            );
          })}
        </ScrollView>
      ) : null}
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <FlatList
          data={consultas}
          keyExtractor={(c) => String(c.id)}
          renderItem={({ item }) => <Tarjeta c={item} />}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            preguntar.isPending ? (
              <Animated.View style={{ backgroundColor: colores.superficie }} entering={FadeIn.duration(200)} className="mb-4 rounded-xl border border-borde p-4" accessibilityLiveRegion="polite">
                <Texto peso="medium">{preguntar.variables}</Texto>
                <View className="mb-3 mt-3 flex-row items-center gap-2">
                  <Gogo tamano={24} />
                  <Texto variante="secundario" className="flex-1">{NOMBRE_MASCOTA} está revisando el itinerario, los gastos y las notas…</Texto>
                </View>
                <View className="gap-2">
                  <Skeleton alto={14} redondeo={6} />
                  <Skeleton alto={14} ancho="70%" redondeo={6} />
                </View>
              </Animated.View>
            ) : undefined
          }
          ListEmptyComponent={
            preguntar.isPending ? undefined : (
              <View className="flex-1 justify-center pb-10">
                <View className="items-center">
                  <Gogo tamano={88} />
                  <Texto variante="titulo" className="mt-4 text-center">
                    Hola, soy {NOMBRE_MASCOTA}
                  </Texto>
                  <Texto variante="secundario" className="mt-1 text-center" numberOfLines={1}>
                    {viaje.data ? `Pregúntame sobre ${viaje.data.nombre}` : ' '}
                  </Texto>
                  <Texto variante="secundario" className="mt-2 text-center">
                    Respondo con el itinerario, los gastos y las notas del viaje. Las respuestas no se guardan ni las ve el grupo.
                  </Texto>
                </View>
                <View className="mt-6 gap-2">
                  {(grupal ? SUGERENCIAS_GRUPO : SUGERENCIAS_SOLO).map((s) => (
                    <Presionable
                      key={s}
                      onPress={() => enviar(s)}
                      disabled={bloqueado}
                      accessibilityRole="button"
                      accessibilityLabel={`Preguntar: ${s}`}
                      className="rounded-xl border border-borde px-4 py-3"
                    >
                      <Texto className={bloqueado ? 'text-texto-3' : ''}>{s}</Texto>
                    </Presionable>
                  ))}
                </View>
              </View>
            )
          }
        />

        <View className="border-t border-borde bg-fondo px-5 pt-3" style={{ paddingBottom: Math.max(bottom, 12) }}>
          {preguntar.isError ? (
            <Texto variante="secundario" className="mb-2 text-peligro" accessibilityLiveRegion="polite">
              {preguntar.error.message}
            </Texto>
          ) : null}
          <View className="flex-row items-center gap-2">
            <TextInput
              value={texto}
              onChangeText={setTexto}
              onSubmitEditing={() => enviar()}
              submitBehavior="submit"
              returnKeyType="send"
              editable={!bloqueado}
              placeholder="Escribe tu pregunta"
              placeholderTextColor={colores.texto3}
              selectionColor={colores.acento}
              cursorColor={colores.acento}
              maxLength={300}
              maxFontSizeMultiplier={MAX_ESCALA_LETRA}
              accessibilityLabel="Pregunta para el asistente"
              className="h-12 flex-1 rounded-xl border border-borde bg-superficie px-4"
              style={{ fontFamily: familias.regular, fontSize: 15, color: colores.texto }}
            />
            <BotonIcono onPress={() => enviar()} etiqueta="Enviar pregunta" deshabilitado={texto.trim().length < 3 || preguntar.isPending || bloqueado}>
              <SendHorizontal size={22} color={texto.trim().length >= 3 && !bloqueado ? colores.acento : colores.texto3} strokeWidth={TRAZO_ICONO} />
            </BotonIcono>
          </View>
          <Texto variante="secundario" className="mt-2 text-center">
            {aviso}
          </Texto>
        </View>
      </KeyboardAvoidingView>
    </Fondo>
  );
}
