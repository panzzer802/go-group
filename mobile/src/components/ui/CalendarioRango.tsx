import { addDays, addMonths, endOfMonth, format, isAfter, isBefore, isSameDay, startOfDay, startOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { haptica } from '../../hooks/haptica';
import { colores, TRAZO_ICONO } from '../../theme';
import { BotonIcono } from './BotonIcono';
import { ChevronLeft, ChevronRight } from './iconos';
import { Texto } from './Texto';
import { useTemblor } from './useTemblor';

interface Props {
  inicio?: Date;
  fin?: Date;
  /** Se llama en cada toque: primero con (fecha, undefined) y luego con (inicio, fin). */
  onCambiar: (inicio: Date | undefined, fin: Date | undefined) => void;
  /** Días máximos del rango (contando inicio y fin). */
  maxDias?: number;
  error?: string;
  sacudir?: number;
}

const DIAS_SEMANA = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/**
 * Un solo calendario para elegir el rango del viaje: el primer toque marca la salida y el segundo el
 * regreso (si el segundo es antes que la salida, se vuelve la nueva salida). Un tercer toque empieza
 * otro rango. Los días entre ambos se resaltan.
 */
export function CalendarioRango({ inicio, fin, onCambiar, maxDias = 60, error, sacudir = 0 }: Props) {
  const [mes, setMes] = useState(() => startOfMonth(inicio ?? new Date()));
  const { temblar, estiloTemblor } = useTemblor();

  useEffect(() => {
    if (error && sacudir > 0) temblar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sacudir]);

  // Semanas del mes (lunes a domingo), con huecos al principio.
  const celdas = useMemo(() => {
    const primero = startOfMonth(mes);
    const huecos = (primero.getDay() + 6) % 7;
    const total = endOfMonth(mes).getDate();
    return [...Array<Date | null>(huecos).fill(null), ...Array.from({ length: total }, (_, i) => addDays(primero, i))];
  }, [mes]);

  const tocar = (d: Date) => {
    haptica.seleccion();
    if (!inicio || fin) return onCambiar(d, undefined);
    if (isBefore(d, inicio)) return onCambiar(d, undefined);
    if (isAfter(d, addDays(inicio, maxDias - 1))) return onCambiar(d, undefined);
    onCambiar(inicio, d);
  };

  const hoy = startOfDay(new Date());
  const titulo = format(mes, "MMMM 'de' yyyy", { locale: es });

  return (
    <Animated.View style={estiloTemblor} className={`rounded-2xl border bg-superficie p-3 ${error ? 'border-peligro' : 'border-borde'}`}>
      <View className="mb-2 flex-row items-center justify-between">
        <BotonIcono onPress={() => setMes((m) => addMonths(m, -1))} etiqueta="Mes anterior">
          <ChevronLeft size={20} color={colores.texto} strokeWidth={TRAZO_ICONO} />
        </BotonIcono>
        <Texto peso="semibold" className="capitalize">
          {titulo}
        </Texto>
        <BotonIcono onPress={() => setMes((m) => addMonths(m, 1))} etiqueta="Mes siguiente">
          <ChevronRight size={20} color={colores.texto} strokeWidth={TRAZO_ICONO} />
        </BotonIcono>
      </View>

      <View className="flex-row">
        {DIAS_SEMANA.map((d, i) => (
          <View key={i} className="flex-1 items-center py-1">
            <Texto variante="etiqueta">{d}</Texto>
          </View>
        ))}
      </View>

      <View className="flex-row flex-wrap">
        {celdas.map((d, i) => {
          if (!d) return <View key={`h${i}`} style={{ width: `${100 / 7}%`, height: 42 }} />;
          const esInicio = !!inicio && isSameDay(d, inicio);
          const esFin = !!fin && isSameDay(d, fin);
          const enMedio = !!inicio && !!fin && isAfter(d, inicio) && isBefore(d, fin);
          const extremo = esInicio || esFin;
          const pasado = isBefore(d, hoy);
          // La franja del rango une los días: media franja en los extremos y completa en medio.
          const franja = !!inicio && !!fin && !isSameDay(inicio, fin) && (enMedio || extremo);
          return (
            <View key={d.toISOString()} style={{ width: `${100 / 7}%`, height: 42 }} className="items-center justify-center">
              {franja ? (
                <View
                  className="absolute bg-acento/15"
                  style={{ top: 5, bottom: 5, left: esInicio ? '50%' : 0, right: esFin ? '50%' : 0 }}
                />
              ) : null}
              <Pressable
                onPress={() => tocar(d)}
                accessibilityRole="button"
                accessibilityState={{ selected: extremo }}
                accessibilityLabel={`${format(d, "EEEE d 'de' MMMM", { locale: es })}${esInicio ? ', salida' : esFin ? ', regreso' : ''}`}
                className={`h-8 w-8 items-center justify-center rounded-full ${extremo ? 'bg-acento-boton' : ''}`}
              >
                <Texto
                  peso={extremo ? 'semibold' : undefined}
                  className={extremo ? 'text-sobre-acento' : pasado ? 'text-texto-3' : enMedio ? 'text-acento' : ''}
                >
                  {d.getDate()}
                </Texto>
              </Pressable>
            </View>
          );
        })}
      </View>
    </Animated.View>
  );
}
