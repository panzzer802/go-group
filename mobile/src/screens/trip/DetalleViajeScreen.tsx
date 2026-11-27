import { useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Alert, Share, StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  FadeIn,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Avatar,
  BotonAnimado,
  EstadoVacio,
  Fondo,
  PestanasAnimadas,
  Presionable,
  Skeleton,
  Texto,
  type OpcionPestana,
} from '../../components/ui';
import { haptica } from '../../hooks/haptica';
import { clavesViajes, useEliminarViaje, useQuitarMiembro, useViaje } from '../../hooks/useViajes';
import { mensajeDeError } from '../../services/api';
import type { PantallaViaje } from '../../navigation/tipos';
import { useAuthStore } from '../../store/authStore';
import { colores, entradaCascada } from '../../theme';
import type { Miembro, ViajeDetalle } from '../../types/dtos';
import { duracionDias, emojiDestino, pesos, rangoFechas } from '../../utils/formato';

const ALTO_ENCABEZADO = 280;
const MAX_INTEGRANTES = 8;

type Pestana = 'itinerario' | 'gastos' | 'votos' | 'mas';

function BotonRedondo({ icono, etiqueta, onPress }: { icono: string; etiqueta: string; onPress: () => void }) {
  return (
    <Presionable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      hitSlop={6}
      className="h-10 w-10 items-center justify-center rounded-full bg-black/30"
    >
      <Texto className="text-base">{icono}</Texto>
    </Presionable>
  );
}

function Dato({ icono, titulo, valor }: { icono: string; titulo: string; valor: string }) {
  return (
    <View className="flex-1 rounded-2xl border border-white/10 bg-white/10 p-3">
      <Texto className="text-lg">{icono}</Texto>
      <Texto className="mt-1 text-[11px] uppercase tracking-wider text-white/50">{titulo}</Texto>
      <Texto peso="bold" className="text-sm" numberOfLines={1}>
        {valor}
      </Texto>
    </View>
  );
}

function FilaMiembro({
  miembro,
  esYo,
  puedeQuitar,
  onQuitar,
}: {
  miembro: Miembro;
  esYo: boolean;
  puedeQuitar: boolean;
  onQuitar: () => void;
}) {
  const organizador = miembro.rolEnViaje === 'Organizador';
  return (
    <View className="flex-row items-center gap-3 py-2">
      <Avatar animal={miembro.avatarAnimal} fotoUrl={miembro.fotoUrl} tamano={40} />
      <View className="flex-1">
        <Texto peso="semibold" numberOfLines={1}>
          {miembro.nombre}
          {esYo ? <Texto className="text-white/50"> (tú)</Texto> : null}
        </Texto>
        <Texto className={`text-xs ${organizador ? 'text-amber-200' : 'text-white/50'}`}>{organizador ? '⭐ Organizador' : 'Participante'}</Texto>
      </View>
      {puedeQuitar ? (
        <Presionable
          onPress={onQuitar}
          accessibilityRole="button"
          accessibilityLabel={`Quitar a ${miembro.nombre}`}
          className="h-8 w-8 items-center justify-center rounded-full bg-rose-500/15"
        >
          <Texto className="text-xs text-rose-300">✕</Texto>
        </Presionable>
      ) : null}
    </View>
  );
}

/** Contenido de la pestaña "Más": código, integrantes y acciones. */
function PestanaMas({ viaje, miId, onEditar, onEliminar, onSalir, onQuitar, ocupado }: {
  viaje: ViajeDetalle;
  miId: number;
  onEditar: () => void;
  onEliminar: () => void;
  onSalir: () => void;
  onQuitar: (m: Miembro) => void;
  ocupado: boolean;
}) {
  const soyOrganizador = viaje.miRol === 'Organizador';
  return (
    <View className="gap-4">
      {viaje.tipo === 'Grupal' ? (
        <View className="rounded-3xl border border-white/10 bg-white/5 px-4 py-2">
          <Texto peso="semibold" className="mt-2 text-xs uppercase tracking-wider text-white/50">
            Integrantes · {viaje.miembros.length}/{MAX_INTEGRANTES}
          </Texto>
          {viaje.miembros.map((m) => (
            <FilaMiembro
              key={m.usuarioId}
              miembro={m}
              esYo={m.usuarioId === miId}
              puedeQuitar={soyOrganizador && m.usuarioId !== miId}
              onQuitar={() => onQuitar(m)}
            />
          ))}
        </View>
      ) : null}

      {soyOrganizador ? (
        <View className="gap-3">
          <BotonAnimado titulo="✏️  Editar viaje" variante="vidrio" onPress={onEditar} />
          <BotonAnimado titulo="🗑️  Eliminar viaje" variante="peligro" onPress={onEliminar} cargando={ocupado} />
        </View>
      ) : (
        <BotonAnimado titulo="🚪  Salir del viaje" variante="peligro" onPress={onSalir} cargando={ocupado} />
      )}
    </View>
  );
}

export function DetalleViajeScreen({ navigation, route }: PantallaViaje<'DetalleViaje'>) {
  const { id } = route.params;
  const viaje = useViaje(id);
  const usuario = useAuthStore((s) => s.usuario);
  const eliminar = useEliminarViaje();
  const quitar = useQuitarMiembro(id);
  const qc = useQueryClient();
  const { top } = useSafeAreaInsets();
  const [pestana, setPestana] = useState<Pestana>('itinerario');

  // ---------- Encabezado con parallax ----------
  const scrollY = useSharedValue(0);
  const alDesplazar = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  // Parallax: al subir, el encabezado se mueve a la MITAD de la velocidad del contenido
  // (translateY = -scrollY / 2). Si se jala hacia abajo (rebote de iOS), se agranda (scale).
  const estiloEncabezado = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          scrollY.value,
          [-ALTO_ENCABEZADO, 0, ALTO_ENCABEZADO],
          [ALTO_ENCABEZADO / 2, 0, -ALTO_ENCABEZADO / 2],
        ),
      },
      { scale: interpolate(scrollY.value, [-ALTO_ENCABEZADO, 0], [2, 1], Extrapolation.CLAMP) },
    ],
  }));
  // El contenido grande del encabezado se desvanece al colapsar.
  const estiloContenidoEncabezado = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, ALTO_ENCABEZADO * 0.55], [1, 0], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(scrollY.value, [0, ALTO_ENCABEZADO], [0, -40], Extrapolation.CLAMP) }],
  }));
  // La barra superior compacta aparece cuando el encabezado ya se colapsó.
  const estiloBarra = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [ALTO_ENCABEZADO - 140, ALTO_ENCABEZADO - 90], [0, 1], Extrapolation.CLAMP),
  }));

  const salirAInicio = () => {
    qc.removeQueries({ queryKey: clavesViajes.detalle(id) });
    navigation.navigate('Main', { screen: 'Inicio' });
  };

  if (viaje.isPending) {
    return (
      <Fondo bordes={[]}>
        <Skeleton alto={ALTO_ENCABEZADO} redondeo={0} />
        <View className="gap-4 p-5">
          <Skeleton alto={28} ancho="65%" />
          <View className="flex-row gap-3">
            <Skeleton alto={80} ancho="31%" />
            <Skeleton alto={80} ancho="31%" />
            <Skeleton alto={80} ancho="31%" />
          </View>
          <Skeleton alto={110} />
        </View>
      </Fondo>
    );
  }

  if (viaje.isError) {
    return (
      <Fondo>
        <View className="flex-1 justify-center px-6">
          <EstadoVacio
            emoji="🔒"
            titulo="No puedes ver este viaje"
            descripcion={viaje.error.message}
            accion={{ titulo: 'Regresar', onPress: () => navigation.goBack() }}
          />
        </View>
      </Fondo>
    );
  }

  const v = viaje.data;
  const soyOrganizador = v.miRol === 'Organizador';
  const grupal = v.tipo === 'Grupal';

  const opciones: OpcionPestana<Pestana>[] = [
    { valor: 'itinerario', etiqueta: 'Itinerario' },
    { valor: 'gastos', etiqueta: 'Gastos' },
    // RF-17: en un viaje individual se ocultan las funciones de grupo.
    ...(grupal ? [{ valor: 'votos' as Pestana, etiqueta: 'Votos' }] : []),
    { valor: 'mas', etiqueta: 'Más' },
  ];

  const compartir = async () => {
    haptica.ligera();
    await Share.share({
      message: `¡Únete a mi viaje "${v.nombre}" a ${v.destino} en GO-GROUP! ✈️\nAbre la app, toca "Unirme con código" y escribe: ${v.codigoInvitacion}`,
    });
  };

  const confirmarEliminar = () => {
    haptica.aviso();
    Alert.alert('Eliminar viaje', `Se borrará "${v.nombre}" con toda su información para todos los integrantes. Esta acción no se puede deshacer.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () =>
          eliminar.mutate(v.id, {
            onSuccess: () => {
              haptica.exito();
              salirAInicio();
            },
            onError: (e) => Alert.alert('No se pudo eliminar', mensajeDeError(e)),
          }),
      },
    ]);
  };

  const confirmarSalir = () => {
    if (!usuario) return;
    haptica.aviso();
    Alert.alert('Salir del viaje', `¿Seguro que quieres salir de "${v.nombre}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Salir',
        style: 'destructive',
        onPress: () =>
          quitar.mutate(usuario.id, {
            onSuccess: () => {
              haptica.exito();
              salirAInicio();
            },
            onError: (e) => Alert.alert('No se pudo salir', mensajeDeError(e)),
          }),
      },
    ]);
  };

  const confirmarQuitar = (m: Miembro) => {
    haptica.aviso();
    Alert.alert('Quitar integrante', `¿Quitar a ${m.nombre} del viaje?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Quitar',
        style: 'destructive',
        onPress: () =>
          quitar.mutate(m.usuarioId, {
            onSuccess: () => haptica.exito(),
            onError: (e) => Alert.alert('No se pudo quitar', mensajeDeError(e)),
          }),
      },
    ]);
  };

  const editarViaje = () => navigation.navigate('FormularioViaje', { id: v.id });

  return (
    <View className="flex-1 bg-fondo-abajo">
      {/* Encabezado (detrás del scroll) */}
      <Animated.View style={[styles.encabezado, estiloEncabezado]}>
        <LinearGradient
          colors={grupal ? [colores.acento.naranja, colores.acento.rosa, colores.fondo.medio] : [colores.acento.cielo, colores.acento.indigo, colores.fondo.medio]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.6, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View className="absolute -right-10 -top-6 h-56 w-56 rounded-full bg-white/10" />
        <View className="absolute -left-16 bottom-4 h-40 w-40 rounded-full bg-white/10" />
        <Animated.View style={[{ flex: 1, justifyContent: 'flex-end', padding: 20, paddingBottom: 44 }, estiloContenidoEncabezado]}>
          <Texto style={{ fontSize: 56, lineHeight: 68 }}>{emojiDestino(v.destino)}</Texto>
          <Texto peso="extrabold" className="text-3xl" numberOfLines={2}>
            {v.nombre}
          </Texto>
          <Texto peso="medium" className="mt-1 text-sm text-white/80">
            📍 {v.destino} · {grupal ? '👥 Grupal' : '🧍 Individual'}
          </Texto>
        </Animated.View>
      </Animated.View>

      <Animated.ScrollView
        onScroll={alDesplazar}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: ALTO_ENCABEZADO - 28, paddingBottom: 48 }}
      >
        <View className="min-h-full rounded-t-4xl bg-fondo-abajo px-5 pt-6">
          {/* Datos */}
          <Animated.View entering={entradaCascada(0, 100)} className="flex-row gap-3">
            <Dato icono="🗓️" titulo="Fechas" valor={rangoFechas(v.fechaInicio, v.fechaFin)} />
            <Dato icono="⏱️" titulo="Duración" valor={`${duracionDias(v.fechaInicio, v.fechaFin)} días`} />
            <Dato icono="💰" titulo="Por persona" valor={v.presupuestoPorPersona === null ? '—' : pesos(v.presupuestoPorPersona)} />
          </Animated.View>

          {/* Código para compartir */}
          {grupal && v.codigoInvitacion ? (
            <Animated.View entering={entradaCascada(1, 100)} className="mt-4 overflow-hidden rounded-3xl border border-white/15 bg-white/10 p-4">
              <Texto className="text-xs uppercase tracking-wider text-white/50">Código de invitación</Texto>
              <View className="mt-1 flex-row items-center justify-between">
                <Texto peso="extrabold" className="text-3xl text-amber-200" style={{ letterSpacing: 6 }} selectable>
                  {v.codigoInvitacion}
                </Texto>
                <BotonAnimado titulo="Compartir" variante="secundario" compacto onPress={compartir} icono={<Texto>📤</Texto>} />
              </View>
              <Texto className="mt-1 text-xs text-white/50">
                {v.miembros.length}/{MAX_INTEGRANTES} integrantes
                {v.miembros.length >= MAX_INTEGRANTES ? ' · el viaje está lleno' : ''}
              </Texto>
            </Animated.View>
          ) : null}

          {/* Integrantes (vista rápida) */}
          {grupal ? (
            <Animated.View entering={entradaCascada(2, 100)} className="mt-4">
              <Presionable onPress={() => setPestana('mas')} escala={0.98} className="flex-row items-center gap-3 rounded-3xl border border-white/10 bg-white/5 p-3">
                <View className="flex-row">
                  {v.miembros.slice(0, 5).map((m, i) => (
                    <View key={m.usuarioId} style={{ marginLeft: i === 0 ? 0 : -12 }}>
                      <Avatar animal={m.avatarAnimal} fotoUrl={m.fotoUrl} tamano={36} />
                    </View>
                  ))}
                </View>
                <Texto className="flex-1 text-sm text-white/70" numberOfLines={1}>
                  {v.miembros.map((m) => m.nombre.split(' ')[0]).join(', ')}
                </Texto>
                <Texto className="text-white/40">›</Texto>
              </Presionable>
            </Animated.View>
          ) : null}

          {/* Pestañas */}
          <Animated.View entering={entradaCascada(3, 100)} className="mt-5">
            <PestanasAnimadas estilo="subrayado" opciones={opciones} valor={pestana} onCambiar={setPestana} />
          </Animated.View>

          <Animated.View key={pestana} entering={FadeIn.duration(250)} className="mt-4">
            {pestana === 'itinerario' && (
              <EstadoVacio emoji="🗺️" titulo="Itinerario por día" descripcion="Aquí aparecerán las actividades de cada día. Llega en la semana 3." />
            )}
            {pestana === 'gastos' && (
              <EstadoVacio emoji="💸" titulo="Gastos y balance" descripcion="Registra gastos y descubre quién le debe a quién. Llega en la semana 4." />
            )}
            {pestana === 'votos' && (
              <EstadoVacio emoji="🗳️" titulo="Votaciones" descripcion="Decidan entre todos a dónde ir. Llega en la semana 4." />
            )}
            {pestana === 'mas' && usuario && (
              <PestanaMas
                viaje={v}
                miId={usuario.id}
                onEditar={editarViaje}
                onEliminar={confirmarEliminar}
                onSalir={confirmarSalir}
                onQuitar={confirmarQuitar}
                ocupado={eliminar.isPending || quitar.isPending}
              />
            )}
          </Animated.View>
        </View>
      </Animated.ScrollView>

      {/* Barra superior fija: fondo y título aparecen al colapsar */}
      <View style={[styles.barra, { paddingTop: top + 6 }]} pointerEvents="box-none">
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colores.fondo.arriba }, estiloBarra]} />
        <BotonRedondo icono="←" etiqueta="Regresar" onPress={() => navigation.goBack()} />
        <Animated.View style={[{ flex: 1, paddingHorizontal: 12 }, estiloBarra]}>
          <Texto peso="bold" className="text-base" numberOfLines={1}>
            {v.nombre}
          </Texto>
        </Animated.View>
        {soyOrganizador ? (
          <View className="flex-row gap-2">
            <BotonRedondo icono="✏️" etiqueta="Editar viaje" onPress={editarViaje} />
            <BotonRedondo icono="🗑️" etiqueta="Eliminar viaje" onPress={confirmarEliminar} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  encabezado: { position: 'absolute', top: 0, left: 0, right: 0, height: ALTO_ENCABEZADO, overflow: 'hidden' },
  barra: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
});
