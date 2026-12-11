import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  EllipsisVertical,
  Lock,
  MapPin,
  Share2,
  WifiOff,
} from '../../components/ui/iconos';
import { useState, type ReactNode } from 'react';
import { Alert, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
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
import { PestanaMas } from '../../components/trip/PestanaMas';
import { ResumenViaje } from '../../components/trip/ResumenViaje';
import { ContenidoEquipaje } from './EquipajeScreen';
import { ContenidoVaca } from './VacaScreen';
import { PestanaVotos } from '../../components/trip/PestanaVotos';
import {
  AvisoDemo,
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
import { clavesViajes, useEliminarViaje, useQuitarMiembro, useTransferirOrganizador, useViaje } from '../../hooks/useViajes';
import type { PantallaViaje } from '../../navigation/tipos';
import { mensajeDeError, type ApiError } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { colores, entrada, TRAZO_ICONO } from '../../theme';
import type { Miembro } from '../../types/dtos';
import { accesoPerdido, fallaDePantalla } from '../../utils/errores';
import { rangoFechas } from '../../utils/formato';

type Pestana = 'itinerario' | 'gastos' | 'grupo' | 'mas';

/**
 * Detalle del viaje. La barra superior es FIJA (no flota sobre el contenido): el título
 * aparece y se dibuja una línea inferior en cuanto empieza el scroll, calculado en el hilo de UI.
 */
export function DetalleViajeScreen({ navigation, route }: PantallaViaje<'DetalleViaje'>) {
  const { id } = route.params;
  const viaje = useViaje(id);
  const usuario = useAuthStore((s) => s.usuario);
  const invitado = useAuthStore((s) => s.soloLectura);
  const eliminar = useEliminarViaje();
  const quitar = useQuitarMiembro(id);
  const transferir = useTransferirOrganizador(id);
  const qc = useQueryClient();
  const [pestana, setPestana] = useState<Pestana>('itinerario');
  const [seccionGastos, setSeccionGastos] = useState<'gastos' | 'vaca'>('gastos');
  const [seccionGrupo, setSeccionGrupo] = useState<'votaciones' | 'equipaje'>('votaciones');

  const perdido = accesoPerdido(viaje.error);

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
        <View className="flex-row items-center justify-end gap-1">{derecha}</View>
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
    // Grupo: votaciones y equipaje. En un viaje individual solo hay equipaje y la pestaña se llama así.
    { valor: 'grupo', etiqueta: grupal ? 'Grupo' : 'Equipaje' },
    { valor: 'mas', etiqueta: 'Más' },
  ];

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
    Alert.alert('Quitar integrante', `¿Quitar a ${m.nombre} del viaje? El código de invitación cambiará para que no pueda volver a entrar.`, [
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

  // RF-06: pasar el rol de organizador; después se ofrece salir del viaje.
  const confirmarOrganizador = (m: Miembro) => {
    haptica.aviso();
    Alert.alert('Nuevo organizador', `${m.nombre} será el organizador de "${v.nombre}" y tú quedarás como participante.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Hacer organizador',
        onPress: () =>
          transferir.mutate(m.usuarioId, {
            onSuccess: () => {
              haptica.exito();
              Alert.alert('Listo', `${m.nombre} ahora es el organizador. ¿Quieres salir del viaje?`, [
                { text: 'Quedarme', style: 'cancel' },
                { text: 'Salir del viaje', style: 'destructive', onPress: confirmarSalir },
              ]);
            },
            onError: (e) => Alert.alert('No se pudo cambiar', mensajeDeError(e)),
          }),
      },
    ]);
  };

  const editarViaje = () => navigation.navigate('FormularioViaje', { id: v.id });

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
    <>
      {/* Compartir: abre el código de invitación con su QR (solo viajes grupales). */}
      {grupal && v.codigoInvitacion ? (
        <Presionable
          onPress={() => navigation.navigate('Compartir', { viajeId: v.id })}
          accessibilityRole="button"
          accessibilityLabel="Compartir el código del viaje"
          className="h-9 flex-row items-center gap-1.5 rounded-full border border-borde px-3"
        >
          <Share2 size={16} color={colores.acento} strokeWidth={TRAZO_ICONO} />
          <Texto variante="secundario" peso="semibold" className="text-acento">
            Compartir
          </Texto>
        </Presionable>
      ) : null}
      <BotonIcono onPress={abrirMenu} etiqueta="Más opciones">
        <EllipsisVertical size={20} color={colores.texto} strokeWidth={TRAZO_ICONO} />
      </BotonIcono>
    </>
  );

  return (
    <Fondo>
      {barra(menu, v.nombre)}

      <KeyboardAwareScrollView bottomOffset={32} keyboardShouldPersistTaps="handled" onScroll={alDesplazar} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerClassName="px-5 pb-12 pt-2">
        {/* Encabezado del viaje */}
        <Animated.View entering={entrada()}>
          <Texto variante="etiqueta">{grupal ? 'Viaje grupal' : 'Viaje individual'}</Texto>
          <Texto variante="display" className="mt-1" numberOfLines={3}>
            {v.nombre}
          </Texto>
          <View className="mt-2 flex-row items-center gap-1.5">
            <MapPin size={16} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
            <Texto variante="secundario" className="flex-1" numberOfLines={1}>
              {v.destino} · {rangoFechas(v.fechaInicio, v.fechaFin)}
            </Texto>
          </View>
        </Animated.View>

        {/* Resumen plegable: fechas, personas y presupuesto (por persona × personas = total). */}
        <View className="mt-4">
          <ResumenViaje viaje={v} />
        </View>

        {invitado ? (
          <View className="mt-4">
            <AvisoDemo />
          </View>
        ) : null}

        {/* Pase de lista vigente sin confirmar (RF-13) */}
        {grupal && !invitado ? <AvisoPaseLista viajeId={v.id} /> : null}

        {/* Pestañas: lo primero que se ve; integrantes, dinero y ajustes están en "Más"; el código, en "Compartir". */}
        <View className="mt-4">
          <PestanasAnimadas estilo="subrayado" opciones={opciones} valor={pestana} onCambiar={setPestana} />
        </View>

        <Animated.View key={pestana} entering={FadeIn.duration(200)} className="mt-5">
          {pestana === 'itinerario' && (
            usuario ? <PestanaItinerario viaje={v} miId={usuario.id} /> : null
          )}
          {pestana === 'gastos' && usuario ? (
            grupal ? (
              <View className="gap-5">
                <PestanasAnimadas<'gastos' | 'vaca'>
                  opciones={[
                    { valor: 'gastos', etiqueta: 'Gastos' },
                    { valor: 'vaca', etiqueta: 'Vaca' },
                  ]}
                  valor={seccionGastos}
                  onCambiar={setSeccionGastos}
                />
                {seccionGastos === 'gastos' ? <PestanaGastos viaje={v} miId={usuario.id} /> : <ContenidoVaca viajeId={v.id} incrustado />}
              </View>
            ) : (
              <PestanaGastos viaje={v} miId={usuario.id} />
            )
          ) : null}
          {pestana === 'grupo' &&
            (grupal ? (
              <View className="gap-5">
                <PestanasAnimadas<'votaciones' | 'equipaje'>
                  opciones={[
                    { valor: 'votaciones', etiqueta: 'Votaciones' },
                    { valor: 'equipaje', etiqueta: 'Equipaje' },
                  ]}
                  valor={seccionGrupo}
                  onCambiar={setSeccionGrupo}
                />
                {seccionGrupo === 'votaciones' ? <PestanaVotos viaje={v} /> : <ContenidoEquipaje viajeId={v.id} incrustado />}
              </View>
            ) : (
              <ContenidoEquipaje viajeId={v.id} incrustado />
            ))}
          {pestana === 'mas' && usuario && (
            <PestanaMas
              viaje={v}
              miId={usuario.id}
              onEditar={editarViaje}
              onEliminar={confirmarEliminar}
              onSalir={confirmarSalir}
              onQuitar={confirmarQuitar}
              onHacerOrganizador={confirmarOrganizador}
              onPaseLista={() => navigation.navigate('PaseLista', { viajeId: v.id })}
              ocupado={eliminar.isPending || quitar.isPending || transferir.isPending}
            />
          )}
        </Animated.View>
      </KeyboardAwareScrollView>
    </Fondo>
  );
}
