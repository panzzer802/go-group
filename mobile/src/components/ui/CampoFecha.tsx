import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { CalendarDays } from './iconos';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { colores, TRAZO_ICONO } from '../../theme';
import { fechaLarga } from '../../utils/formato';
import { Presionable } from './Presionable';
import { Texto } from './Texto';
import { useTemblor } from './useTemblor';

interface Props {
  etiqueta: string;
  valor?: Date;
  onCambiar: (fecha: Date) => void;
  minimo?: Date;
  maximo?: Date;
  error?: string;
  sacudir?: number;
}

/** Selector de fecha nativo (calendario de Android / rueda de iOS) con el estilo de CampoTexto. */
export function CampoFecha({ etiqueta, valor, onCambiar, minimo, maximo, error, sacudir = 0 }: Props) {
  const [mostrarIOS, setMostrarIOS] = useState(false);
  const { temblar, estiloTemblor } = useTemblor();

  useEffect(() => {
    if (error && sacudir > 0) temblar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sacudir]);

  const abrir = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: valor ?? minimo ?? new Date(),
        minimumDate: minimo,
        maximumDate: maximo,
        mode: 'date',
        onChange: (evento, fecha) => {
          if (evento.type === 'set' && fecha) onCambiar(fecha);
        },
      });
    } else {
      setMostrarIOS((m) => !m);
    }
  };

  return (
    <View className="gap-2">
      <Texto variante="etiqueta">{etiqueta}</Texto>
      <Animated.View style={estiloTemblor}>
        <Presionable
          onPress={abrir}
          vibrar={false}
          accessibilityRole="button"
          accessibilityLabel={`${etiqueta}: ${valor ? fechaLarga(valor) : 'sin elegir'}`}
          className={`h-12 flex-row items-center gap-3 rounded-xl border bg-superficie px-3.5 ${error ? 'border-peligro' : 'border-borde'}`}
        >
          <CalendarDays size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
          <Texto className={`flex-1 capitalize ${valor ? 'text-texto' : 'text-texto-3'}`} numberOfLines={1}>
            {valor ? fechaLarga(valor) : 'Elegir fecha'}
          </Texto>
        </Presionable>
      </Animated.View>
      {Platform.OS === 'ios' && mostrarIOS && (
        <DateTimePicker
          value={valor ?? minimo ?? new Date()}
          minimumDate={minimo}
          maximumDate={maximo}
          mode="date"
          display="inline"
          themeVariant="dark"
          accentColor={colores.acento}
          locale="es-MX"
          onChange={(_, fecha) => fecha && onCambiar(fecha)}
        />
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
