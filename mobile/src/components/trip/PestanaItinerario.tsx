import { useNavigation } from '@react-navigation/native';
import { addDays, format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useMemo, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { haptica } from '../../hooks/haptica';
import { useActividades, useEliminarActividad, useGuardarActividad } from '../../hooks/useItinerario';
import { colores, TRAZO_ICONO } from '../../theme';
import type { Actividad, ActividadPeticion, ViajeDetalle } from '../../types/dtos';
import { duracionDias, fechaDesdeApi, fechaParaApi, pesos } from '../../utils/formato';
import { BotonAnimado, CampoTexto, EstadoVacio, Presionable, Skeleton, Texto } from '../ui';
import { Clock, Map as IconoMapa, MapPin, MessageSquare, Pencil, Plus, Trash2 } from '../ui/iconos';

const HORA_VALIDA = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Días del viaje como 'yyyy-MM-dd'. */
function diasDelViaje(inicio: string, fin: string): string[] {
  const primero = fechaDesdeApi(inicio);
  return Array.from({ length: duracionDias(inicio, fin) }, (_, i) => fechaParaApi(addDays(primero, i)));
}

/** Tira horizontal de días: "Día 1 · sáb 12". */
function TiraDias({ dias, seleccion, onCambiar }: { dias: string[]; seleccion: string; onCambiar: (d: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {dias.map((d, i) => {
        const activo = d === seleccion;
        const fecha = fechaDesdeApi(d);
        return (
          <Presionable
            key={d}
            onPress={() => {
              haptica.seleccion();
              onCambiar(d);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: activo }}
            accessibilityLabel={`Día ${i + 1}, ${format(fecha, "EEEE d 'de' MMMM", { locale: es })}`}
            className={`min-w-[64px] items-center rounded-xl border px-3 py-2 ${activo ? 'border-acento bg-acento/10' : 'border-borde'}`}
          >
            <Texto variante="etiqueta" className={activo ? 'text-acento' : undefined}>
              Día {i + 1}
            </Texto>
            <Texto peso="semibold" className={`mt-0.5 ${activo ? 'text-acento' : ''}`}>
              {format(fecha, 'EEE d', { locale: es })}
            </Texto>
          </Presionable>
        );
      })}
    </ScrollView>
  );
}

interface Borrador {
  titulo: string;
  hora: string;
  lugar: string;
  costo: string;
  descripcion: string;
}

const borradorVacio: Borrador = { titulo: '', hora: '', lugar: '', costo: '', descripcion: '' };

function desdeActividad(a: Actividad): Borrador {
  return {
    titulo: a.titulo,
    hora: a.horaInicio ? a.horaInicio.slice(0, 5) : '',
    lugar: a.lugar ?? '',
    costo: a.costoEstimado != null ? String(a.costoEstimado) : '',
    descripcion: a.descripcion ?? '',
  };
}

/** Formulario para crear o editar una actividad del día seleccionado. */
function FormularioActividad({
  viajeId,
  fecha,
  actividad,
  onListo,
}: {
  viajeId: number;
  fecha: string;
  actividad: Actividad | null;
  onListo: () => void;
}) {
  const [b, setB] = useState<Borrador>(actividad ? desdeActividad(actividad) : borradorVacio);
  const [error, setError] = useState<string | null>(null);
  const guardar = useGuardarActividad(viajeId);
  const cambiar = (campo: keyof Borrador) => (t: string) => {
    setB((x) => ({ ...x, [campo]: t }));
    setError(null);
  };

  const enviar = () => {
    const titulo = b.titulo.trim();
    if (titulo.length < 2) return setError('El título debe tener al menos 2 caracteres.');
    if (b.hora && !HORA_VALIDA.test(b.hora)) return setError('La hora debe tener el formato HH:mm (por ejemplo 09:30).');
    const costo = b.costo.trim() ? Number(b.costo.replace(',', '.')) : null;
    if (costo != null && (Number.isNaN(costo) || costo < 0)) return setError('El costo debe ser un número mayor o igual a 0.');

    const datos: ActividadPeticion = {
      titulo,
      descripcion: b.descripcion.trim() || null,
      fecha: actividad?.fecha ?? fecha,
      horaInicio: b.hora ? `${b.hora}:00` : null,
      lugar: b.lugar.trim() || null,
      costoEstimado: costo,
    };
    guardar.mutate(
      { id: actividad?.id, datos },
      {
        onSuccess: () => {
          haptica.exito();
          onListo();
        },
        onError: (e) => {
          haptica.error();
          setError(e.message);
        },
      },
    );
  };

  return (
    <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} className="gap-3 rounded-2xl border border-borde bg-superficie p-4">
      <Texto variante="subtitulo">{actividad ? 'Editar actividad' : 'Nueva actividad'}</Texto>
      <CampoTexto etiqueta="Título" value={b.titulo} onChangeText={cambiar('titulo')} placeholder="Playa Olas Altas" maxLength={100} />
      <View className="flex-row gap-3">
        <View className="flex-1">
          <CampoTexto etiqueta="Hora" value={b.hora} onChangeText={cambiar('hora')} placeholder="09:30" icono={Clock} maxLength={5} keyboardType="numbers-and-punctuation" />
        </View>
        <View className="flex-1">
          <CampoTexto etiqueta="Costo estimado" value={b.costo} onChangeText={cambiar('costo')} placeholder="0" keyboardType="decimal-pad" />
        </View>
      </View>
      <CampoTexto etiqueta="Lugar" value={b.lugar} onChangeText={cambiar('lugar')} placeholder="Malecón" icono={MapPin} maxLength={150} />
      <CampoTexto etiqueta="Descripción" value={b.descripcion} onChangeText={cambiar('descripcion')} placeholder="Opcional" maxLength={500} multiline />
      {error ? (
        <Texto variante="secundario" className="text-peligro">
          {error}
        </Texto>
      ) : null}
      <View className="flex-row gap-3">
        <BotonAnimado titulo="Cancelar" variante="secundario" onPress={onListo} className="flex-1" />
        <BotonAnimado titulo="Guardar" onPress={enviar} cargando={guardar.isPending} className="flex-1" />
      </View>
    </Animated.View>
  );
}

function FilaActividad({
  actividad,
  puedeModificar,
  onEditar,
  onEliminar,
  onNotas,
}: {
  actividad: Actividad;
  puedeModificar: boolean;
  onEditar: () => void;
  onEliminar: () => void;
  onNotas: () => void;
}) {
  const a = actividad;
  return (
    <Animated.View layout={LinearTransition} entering={FadeIn.duration(200)} className="flex-row gap-3 border-b border-borde py-3.5">
      <Texto peso="semibold" className="w-12 text-acento">
        {a.horaInicio ? a.horaInicio.slice(0, 5) : '--:--'}
      </Texto>
      <View className="min-w-0 flex-1">
        <Texto peso="semibold" numberOfLines={2}>
          {a.titulo}
        </Texto>
        {a.lugar ? (
          <Texto variante="secundario" numberOfLines={1}>
            {a.lugar}
          </Texto>
        ) : null}
        {a.descripcion ? (
          <Texto variante="secundario" className="mt-1" numberOfLines={3}>
            {a.descripcion}
          </Texto>
        ) : null}
        <Texto variante="secundario" className="mt-1 text-texto-3">
          {a.costoEstimado != null ? `${pesos(a.costoEstimado)} · ` : ''}por {a.creadoPorNombre.split(' ')[0]}
        </Texto>
        <View className="mt-2 flex-row items-center gap-4">
          <Presionable onPress={onNotas} accessibilityRole="button" accessibilityLabel={`Notas de ${a.titulo}`} className="flex-row items-center gap-1.5">
            <MessageSquare size={16} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
            <Texto variante="secundario">{a.totalNotas === 1 ? '1 nota' : `${a.totalNotas} notas`}</Texto>
          </Presionable>
          {puedeModificar ? (
            <>
              <Presionable onPress={onEditar} accessibilityRole="button" accessibilityLabel={`Editar ${a.titulo}`} className="flex-row items-center gap-1.5">
                <Pencil size={16} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
                <Texto variante="secundario">Editar</Texto>
              </Presionable>
              <Presionable onPress={onEliminar} accessibilityRole="button" accessibilityLabel={`Eliminar ${a.titulo}`} className="flex-row items-center gap-1.5">
                <Trash2 size={16} color={colores.peligro} strokeWidth={TRAZO_ICONO} />
                <Texto variante="secundario" className="text-peligro">
                  Eliminar
                </Texto>
              </Presionable>
            </>
          ) : null}
        </View>
      </View>
    </Animated.View>
  );
}

/** Pestaña Itinerario (RF-07): tira de días, actividades del día y formulario. */
export function PestanaItinerario({ viaje, miId }: { viaje: ViajeDetalle; miId: number }) {
  const navigation = useNavigation();
  const dias = useMemo(() => diasDelViaje(viaje.fechaInicio, viaje.fechaFin), [viaje.fechaInicio, viaje.fechaFin]);
  const [dia, setDia] = useState(dias[0]);
  const [formulario, setFormulario] = useState<{ actividad: Actividad | null } | null>(null);
  const actividades = useActividades(viaje.id);
  const eliminar = useEliminarActividad(viaje.id);
  const soyOrganizador = viaje.miRol === 'Organizador';

  const delDia = (actividades.data ?? []).filter((a) => a.fecha.slice(0, 10) === dia);

  const confirmarEliminar = (a: Actividad) => {
    haptica.aviso();
    Alert.alert('Eliminar actividad', `Se borrará "${a.titulo}" junto con sus notas.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () =>
          eliminar.mutate(a.id, {
            onSuccess: () => haptica.exito(),
            onError: (e) => Alert.alert('No se pudo eliminar', e.message),
          }),
      },
    ]);
  };

  return (
    <View>
      <TiraDias
        dias={dias}
        seleccion={dia}
        onCambiar={(d) => {
          setDia(d);
          setFormulario(null);
        }}
      />

      <View className="mt-5">
        {actividades.isPending ? (
          <View className="gap-3">
            <Skeleton alto={64} redondeo={12} />
            <Skeleton alto={64} redondeo={12} />
          </View>
        ) : actividades.isError ? (
          <EstadoVacio icono={IconoMapa} titulo="No se pudo cargar el itinerario" descripcion={actividades.error.message} accion={{ titulo: 'Reintentar', onPress: () => actividades.refetch() }} />
        ) : delDia.length === 0 && !formulario ? (
          <EstadoVacio icono={IconoMapa} titulo="Sin actividades este día" descripcion="Agrega la primera para que todos sepan el plan." />
        ) : (
          delDia.map((a) => (
            <FilaActividad
              key={a.id}
              actividad={a}
              puedeModificar={soyOrganizador || a.creadoPorId === miId}
              onEditar={() => setFormulario({ actividad: a })}
              onEliminar={() => confirmarEliminar(a)}
              onNotas={() =>
                navigation.navigate('Viaje', {
                  screen: 'NotasActividad',
                  params: { viajeId: viaje.id, actividadId: a.id, titulo: a.titulo, miRol: viaje.miRol },
                })
              }
            />
          ))
        )}
      </View>

      <View className="mt-4">
        {formulario ? (
          <FormularioActividad
            key={formulario.actividad?.id ?? `nueva-${dia}`}
            viajeId={viaje.id}
            fecha={dia}
            actividad={formulario.actividad}
            onListo={() => setFormulario(null)}
          />
        ) : (
          <BotonAnimado titulo="Agregar actividad" icono={Plus} variante="secundario" onPress={() => setFormulario({ actividad: null })} />
        )}
      </View>
    </View>
  );
}
