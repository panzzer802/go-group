import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';

import { fechaLarga } from '../../utils/formato';
import { Presionable } from './Presionable';
import { Texto } from './Texto';
import { useTemblor } from './useTemblor';

interface Props {
  etiqueta: string;
  valor?: Date;
  onCambiar: (fecha: Date) => void;
  minimo?: Date;
  error?: string;
  sacudir?: number;
}

/** Selector de fecha nativo (calendario de Android / rueda de iOS) con el estilo de CampoTexto. */
export function CampoFecha({ etiqueta, valor, onCambiar, minimo, error, sacudir = 0 }: Props) {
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
    <View className="gap-1.5">
      <Texto peso="semibold" className="ml-1 text-xs uppercase tracking-wider text-white/60">
        {etiqueta}
      </Texto>
      <Animated.View style={estiloTemblor}>
        <Presionable
          onPress={abrir}
          escala={0.98}
          accessibilityRole="button"
          accessibilityLabel={`${etiqueta}: ${valor ? fechaLarga(valor) : 'sin elegir'}`}
          className={`h-14 flex-row items-center gap-3 rounded-2xl border-2 bg-white/10 px-4 ${error ? 'border-rose-400' : 'border-white/15'}`}
        >
          <Texto className="text-lg">📅</Texto>
          <Texto peso="medium" className={`flex-1 text-base capitalize ${valor ? 'text-white' : 'text-white/40'}`}>
            {valor ? fechaLarga(valor) : 'Elegir fecha'}
          </Texto>
        </Presionable>
      </Animated.View>
      {Platform.OS === 'ios' && mostrarIOS && (
        <DateTimePicker
          value={valor ?? minimo ?? new Date()}
          minimumDate={minimo}
          mode="date"
          display="inline"
          themeVariant="dark"
          locale="es-MX"
          onChange={(_, fecha) => fecha && onCambiar(fecha)}
        />
      )}
      {error ? (
        <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOut.duration(150)}>
          <Texto peso="medium" className="ml-1 text-xs text-rose-300">
            {error}
          </Texto>
        </Animated.View>
      ) : null}
    </View>
  );
}
