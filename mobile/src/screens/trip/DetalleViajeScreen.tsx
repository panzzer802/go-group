import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  Clock,
  Dices,
  EllipsisVertical,
  Lock,
  LogOut,
  Megaphone,
  MapPin,
  Pencil,
  PiggyBank,
  Share2,
  Trash2,
  UserMinus,
  Wallet,
  WifiOff,
  type LucideIcon,
} from '../../components/ui/iconos';
import { useEffect, useState, type ReactNode } from 'react';
import { Alert, Share, View } from 'react-native';
import Animated, {
  Extrapolation,
  FadeIn,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import { AvisoPaseLista } from '../../components/trip/AvisoPaseLista';
import { PestanaGastos } from '../../components/trip/PestanaGastos';
import { PestanaItinerario } from '../../components/trip/PestanaItinerario';
import { PestanaVotos } from '../../components/trip/PestanaVotos';
import { ProgresoVaca } from '../../components/trip/TarjetaViaje';
import {
  Avatar,
  BotonAnimado,
  BotonIcono,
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
import type { PantallaViaje } from '../../navigation/tipos';
import { mensajeDeError, type ApiError } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { colores, entrada, TRAZO_ICONO } from '../../theme';
import type { Miembro, ViajeDetalle } from '../../types/dtos';
import { accesoPerdido, fallaDePantalla } from '../../utils/errores';
import { duracionDias, pesos, rangoFechas } from '../../utils/formato';

const MAX_INTEGRANTES = 8;

type Pestana = 'itinerario' | 'gastos' | 'votos' | 'mas';

/** Fila "ícono · etiqueta · valor" de la lista de datos del viaje. */
function FilaDato({ icono: Icono, etiqueta, valor, ultima = false }: { icono: LucideIcon; etiqueta: string; valor: string; ultima?: boolean }) {
  return (
    <View className={`flex-row items-center gap-3 py-3.5 ${ultima ? '' : 'border-b border-borde'}`}>
      <Icono size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
      <Texto variante="secundario" className="flex-1">
        {etiqueta}
      </Texto>
      <Texto className="max-w-[60%] text-right" numberOfLines={1}>
        {valor}
      </Texto>
    </View>
  );
}

function FilaMiembro({ miembro, esYo, puedeQuitar, onQuitar }: { miembro: Miembro; esYo: boolean; puedeQuitar: boolean; onQuitar: () => void }) {
  return (
    <View className="flex-row items-center gap-3 py-2.5">
      <Avatar animal={miembro.avatarAnimal} fotoUrl={miembro.fotoUrl} accesorios={miembro.avatarAccesorios} tamano={40} />
      <View className="min-w-0 flex-1">
        <Texto numberOfLines={1}>
          {miembro.nombre}
          {esYo ? <Texto className="text-texto-2"> (tú)</Texto> : null}
        </Texto>
        <Texto variante="secundario">{miembro.rolEnViaje === 'Organizador' ? 'Organizador' : 'Participante'}</Texto>
      </View>
      {puedeQuitar ? (
        <BotonIcono onPress={onQuitar} etiqueta={`Quitar a ${miembro.nombre}`}>
          <UserMinus size={18} color={colores.peligro} strokeWidth={TRAZO_ICONO} />
        </BotonIcono>
      ) : null}
    </View>
  );
}

/** Contenido de la pestaña "Más": integrantes y acciones del viaje. */
function PestanaMas({ viaje, miId, onEditar, onEliminar, onSalir, onQuitar, onRuleta, onVaca, onPaseLista, ocupado }: {
  viaje: ViajeDetalle;
  miId: number;
  onEditar: () => void;
  onEliminar: () => void;
  onSalir: () => void;
  onQuitar: (m: Miembro) => void;
  onRuleta: () => void;
  onVaca: () => void;
  onPaseLista: () => void;
  ocupado: boolean;
}) {
  const soyOrganizador = viaje.miRol === 'Organizador';
  return (
    <View className="gap-6">
      {viaje.tipo === 'Grupal' ? (
        <View>
          <Texto variante="etiqueta" className="mb-1">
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

      <View className="gap-3">
        {viaje.tipo === 'Grupal' ? (
          <>
            <BotonAnimado titulo="Vaca" icono={PiggyBank} variante="secundario" onPress={onVaca} />
            <BotonAnimado titulo="Pase de lista" icono={Megaphone} variante="secundario" onPress={onPaseLista} />
          </>
        ) : null}
        <BotonAnimado titulo="Ruleta para decidir" icono={Dices} variante="secundario" onPress={onRuleta} />
      </View>

      {soyOrganizador ? (
        <View className="gap-3">
          <BotonAnimado titulo="Editar viaje" icono={Pencil} variante="secundario" onPress={onEditar} />
          <BotonAnimado titulo="Eliminar viaje" icono={Trash2} variante="peligro" onPress={onEliminar} cargando={ocupado} />
        </View>
      ) : (
        <BotonAnimado titulo="Salir del viaje" icono={LogOut} variante="peligro" onPress={onSalir} cargando={ocupado} />
      )}
    </View>
  );
}

/**
 * Detalle del viaje. La barra superior es FIJA (no flota sobre el contenido): el título
 * aparece y se dibuja una línea inferior en cuanto empieza el scroll, calculado en el hilo de UI.
 */
export function DetalleViajeScreen({ navigation, route }: PantallaViaje<'DetalleViaje'>) {
  const { id } = route.params;
  const viaje = useViaje(id);
  const usuario = useAuthStore((s) => s.usuario);
  const eliminar = useEliminarViaje();
  const quitar = useQuitarMiembro(id);
  const qc = useQueryClient();
  const [pestana, setPestana] = useState<Pestana>('itinerario');

  // Si el viaje se eliminó o ya no eres integrante, también se quita de "Mis viajes".
  const perdido = accesoPerdido(viaje.error);
  useEffect(() => {
    if (perdido) qc.invalidateQueries({ queryKey: clavesViajes.todos, exact: true });
  }, [perdido, qc]);

  const scrollY = useSharedValue(0);
  const alDesplazar = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const estiloTitulo = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [40, 90], [0, 1], Extrapolation.CLAMP),
  }));
  const estiloLinea = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, 12], [0, 1], Extrapolation.CLAMP),
  }));

  const salirAInicio = () => {
    qc.removeQueries({ queryKey: clavesViajes.detalle(id) });
    navigation.navigate('Main', { screen: 'Inicio' });
  };

  const barra = (derecha?: ReactNode, titulo?: string) => (
    <>
      <View className="h-14 flex-row items-center px-3">
        <BotonIcono onPress={() => navigation.goBack()} etiqueta="Regresar">
          <ArrowLeft size={22} color={colores.texto} strokeWidth={TRAZO_ICONO} />
        </BotonIcono>
        <Animated.View style={[{ flex: 1, paddingHorizontal: 8 }, estiloTitulo]}>
          <Texto variante="subtitulo" peso="semibold" numberOfLines={1}>
            {titulo ?? ''}
          </Texto>
        </Animated.View>
        <View className="w-10 items-end">{derecha}</View>
      </View>
      <Animated.View style={[{ height: 1, backgroundColor: colores.borde }, estiloLinea]} />
    </>
  );

  if (viaje.isPending) {
    return (
      <Fondo>
        {barra()}
        <View className="gap-4 px-5 pt-4" accessibilityLabel="Cargando el viaje">
          <Skeleton alto={12} ancho="30%" />
          <Skeleton alto={30} ancho="75%" />
          <Skeleton alto={14} ancho="45%" />
          <Skeleton alto={150} redondeo={12} className="mt-4" />
        </View>
      </Fondo>
    );
  }

  if (fallaDePantalla(viaje)) {
    const eliminado = perdido && (viaje.error as ApiError).status === 404;
    return (
      <Fondo>
        {barra()}
        <View className="flex-1 justify-center px-5">
          <EstadoVacio
            icono={perdido ? Lock : WifiOff}
            titulo={eliminado ? 'Este viaje ya no existe' : perdido ? 'No puedes ver este viaje' : 'No se pudo cargar el viaje'}
            descripcion={eliminado ? 'El organizador lo eliminó.' : viaje.error.message}
            accion={perdido ? { titulo: 'Ir a mis viajes', onPress: salirAInicio } : { titulo: 'Reintentar', onPress: () => viaje.refetch() }}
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
    await Share.share({
      message: `Únete a mi viaje "${v.nombre}" a ${v.destino} en GO-GROUP.\nAbre la app, toca "Unirme con código" y escribe: ${v.codigoInvitacion}`,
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
    Alert.alert('Salir del viaje', `¿Seguro que quieres salir de "${v.nombre}"? Si tienes cuentas pendientes, seguirán en el balance para que el grupo las salde.`, [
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
  const irVaca = () => navigation.navigate('Vaca', { viajeId: v.id });

  // Menú de la barra superior (antes había botones de editar y eliminar flotando sobre el encabezado).
  const abrirMenu = () => {
    if (soyOrganizador) {
      Alert.alert(v.nombre, undefined, [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar viaje', style: 'destructive', onPress: confirmarEliminar },
        { text: 'Editar viaje', onPress: editarViaje },
      ]);
    } else {
      Alert.alert(v.nombre, undefined, [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Salir del viaje', style: 'destructive', onPress: confirmarSalir },
      ]);
    }
  };

  const menu = (
    <BotonIcono onPress={abrirMenu} etiqueta="Más opciones">
      <EllipsisVertical size={20} color={colores.texto} strokeWidth={TRAZO_ICONO} />
    </BotonIcono>
  );

  return (
    <Fondo>
      {barra(menu, v.nombre)}

      <Animated.ScrollView onScroll={alDesplazar} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerClassName="px-5 pb-12 pt-2">
        {/* Encabezado del viaje */}
        <Animated.View entering={entrada()}>
          <Texto variante="etiqueta">{grupal ? 'Viaje grupal' : 'Viaje individual'}</Texto>
          <Texto variante="display" className="mt-1" numberOfLines={3}>
            {v.nombre}
          </Texto>
          <View className="mt-2 flex-row items-center gap-1.5">
            <MapPin size={16} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
            <Texto variante="secundario" className="flex-1" numberOfLines={1}>
              {v.destino}
            </Texto>
          </View>
        </Animated.View>

        {/* Datos: lista vertical (antes eran 3 cajas que se cortaban en pantallas de 360 dp) */}
        <Animated.View entering={entrada(60)} className="mt-6 rounded-xl border border-borde bg-superficie px-4">
          <FilaDato icono={CalendarDays} etiqueta="Fechas" valor={rangoFechas(v.fechaInicio, v.fechaFin)} />
          <FilaDato icono={Clock} etiqueta="Duración" valor={`${duracionDias(v.fechaInicio, v.fechaFin)} días`} />
          <FilaDato
            icono={Wallet}
            etiqueta={grupal ? 'Presupuesto por persona' : 'Presupuesto'}
            valor={v.presupuestoPorPersona === null ? 'Sin presupuesto' : pesos(v.presupuestoPorPersona)}
            ultima={!v.vaca}
          />
          {v.vaca ? (
            <Presionable onPress={irVaca} accessibilityRole="button" accessibilityLabel="Abrir la vaca" className="flex-row items-center gap-3 py-3.5">
              <View className="flex-1">
                <ProgresoVaca vaca={v.vaca} />
              </View>
              <ChevronRight size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
            </Presionable>
          ) : null}
        </Animated.View>

        {/* Código para compartir: el botón va DEBAJO del código (antes se encimaban en 360 dp) */}
        {grupal && v.codigoInvitacion ? (
          <Animated.View entering={entrada(120)} className="mt-4 rounded-xl border border-borde bg-superficie p-4">
            <Texto variante="etiqueta">Código de invitación</Texto>
            <Texto
              peso="semibold"
              className="mt-2"
              style={{ fontSize: 28, lineHeight: 34, letterSpacing: 4 }}
              selectable
              accessibilityLabel={`Código ${v.codigoInvitacion.split('').join(' ')}`}
            >
              {v.codigoInvitacion}
            </Texto>
            <Texto variante="secundario" className="mt-1">
              {v.miembros.length}/{MAX_INTEGRANTES} integrantes
              {v.miembros.length >= MAX_INTEGRANTES ? ' · el viaje está lleno' : ''}
            </Texto>
            <BotonAnimado titulo="Compartir código" icono={Share2} variante="secundario" compacto onPress={compartir} className="mt-4" />
          </Animated.View>
        ) : null}

        {/* Pase de lista vigente sin confirmar (RF-13) */}
        {grupal ? <AvisoPaseLista viajeId={v.id} /> : null}

        {/* Integrantes (vista rápida) */}
        {grupal ? (
          <Animated.View entering={entrada(160)} className="mt-4">
            <Presionable
              onPress={() => setPestana('mas')}
              accessibilityRole="button"
              accessibilityLabel="Ver integrantes"
              className="flex-row items-center gap-3 rounded-xl border border-borde bg-superficie p-3"
            >
              <View className="flex-row">
                {v.miembros.slice(0, 5).map((m, i) => (
                  <View key={m.usuarioId} style={{ marginLeft: i === 0 ? 0 : -10 }}>
                    <Avatar animal={m.avatarAnimal} fotoUrl={m.fotoUrl} accesorios={m.avatarAccesorios} tamano={32} />
                  </View>
                ))}
              </View>
              <Texto variante="secundario" className="flex-1" numberOfLines={1}>
                {v.miembros.map((m) => m.nombre.split(' ')[0]).join(', ')}
              </Texto>
              <ChevronRight size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
            </Presionable>
          </Animated.View>
        ) : null}

        {/* Pestañas */}
        <View className="mt-6">
          <PestanasAnimadas estilo="subrayado" opciones={opciones} valor={pestana} onCambiar={setPestana} />
        </View>

        <Animated.View key={pestana} entering={FadeIn.duration(200)} className="mt-5">
          {pestana === 'itinerario' && (
            usuario ? <PestanaItinerario viaje={v} miId={usuario.id} /> : null
          )}
          {pestana === 'gastos' && (
            usuario ? <PestanaGastos viaje={v} miId={usuario.id} /> : null
          )}
          {pestana === 'votos' && (
            <PestanaVotos viaje={v} />
          )}
          {pestana === 'mas' && usuario && (
            <PestanaMas
              viaje={v}
              miId={usuario.id}
              onEditar={editarViaje}
              onEliminar={confirmarEliminar}
              onSalir={confirmarSalir}
              onQuitar={confirmarQuitar}
              onRuleta={() => navigation.navigate('Ruleta')}
              onVaca={irVaca}
              onPaseLista={() => navigation.navigate('PaseLista', { viajeId: v.id })}
              ocupado={eliminar.isPending || quitar.isPending}
            />
          )}
        </Animated.View>
      </Animated.ScrollView>
    </Fondo>
  );
}
