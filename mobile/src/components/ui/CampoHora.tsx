import DateTimePicker, { DateTimePickerAndroid, type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { colores, TRAZO_ICONO } from '../../theme';
import { BotonIcono } from './BotonIcono';
import { Clock, X } from './iconos';
import { Presionable } from './Presionable';
import { Texto } from './Texto';
import { useTemblor } from './useTemblor';

interface Props {
  etiqueta: string;
  /** 'HH:mm' o '' (sin hora). */
  valor: string;
  onCambiar: (hora: string) => void;
  error?: string;
  sacudir?: number;
}

const dosDigitos = (n: number) => String(n).padStart(2, '0');

/** 'HH:mm' → Date de hoy a esa hora (el selector necesita un Date). */
function aFecha(hora: string): Date {
  const d = new Date();
  const [h, m] = hora ? hora.split(':').map(Number) : [9, 0];
  d.setHours(h, m, 0, 0);
  return d;
}

const aTexto = (d: Date) => `${dosDigitos(d.getHours())}:${dosDigitos(d.getMinutes())}`;

/**
 * Selector de hora nativo (reloj de Android / rueda de iOS) con el estilo de CampoTexto.
 * La hora es opcional: el botón X la quita.
 */
export function CampoHora({ etiqueta, valor, onCambiar, error, sacudir = 0 }: Props) {
  const [mostrarIOS, setMostrarIOS] = useState(false);
  const { temblar, estiloTemblor } = useTemblor();

  useEffect(() => {
    if (error && sacudir > 0) temblar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sacudir]);

  const alCambiar = (evento: DateTimePickerEvent, fecha?: Date) => {
    if (evento.type === 'set' && fecha) onCambiar(aTexto(fecha));
  };

  const abrir = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value: aFecha(valor), mode: 'time', is24Hour: true, onChange: alCambiar });
    } else {
      setMostrarIOS((m) => !m);
    }
  };

  return (
    <View className="gap-2">
      <Texto variante="etiqueta">{etiqueta}</Texto>
      <Animated.View style={estiloTemblor} className="flex-row items-center gap-2">
        <Presionable
          onPress={abrir}
          vibrar={false}
          accessibilityRole="button"
          accessibilityLabel={`${etiqueta}: ${valor || 'sin hora'}`}
          className={`h-12 flex-1 flex-row items-center gap-3 rounded-xl border bg-superficie px-3.5 ${error ? 'border-peligro' : 'border-borde'}`}
        >
          <Clock size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
          <Texto className={`flex-1 ${valor ? 'text-texto' : 'text-texto-3'}`} numberOfLines={1}>
            {valor || 'Sin hora'}
          </Texto>
        </Presionable>
        {valor ? (
          <BotonIcono onPress={() => onCambiar('')} etiqueta="Quitar la hora">
            <X size={18} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
          </BotonIcono>
        ) : null}
      </Animated.View>
      {Platform.OS === 'ios' && mostrarIOS && (
        <DateTimePicker value={aFecha(valor)} mode="time" display="spinner" themeVariant="dark" locale="es-MX" onChange={alCambiar} />
      )}
      {error ? (
        <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)}>
          <Texto variante="secundario" className="text-peligro">
            {error}
          </Texto>
        </Animated.View>
      ) : null}
    </View>
  );
}
