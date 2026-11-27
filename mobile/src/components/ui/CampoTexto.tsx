import { useEffect, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';

import { colores, familias } from '../../theme';
import { Texto } from './Texto';
import { useTemblor } from './useTemblor';

export interface CampoTextoProps extends TextInputProps {
  etiqueta: string;
  error?: string;
  /** Cambia este número (p. ej. submitCount) para volver a hacer temblar el campo con error. */
  sacudir?: number;
  icono?: ReactNode;
  /** Muestra el botón para ver u ocultar la contraseña. */
  esPassword?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

/** Campo de texto de vidrio con etiqueta, mensaje de error y temblor cuando hay error. */
export function CampoTexto({ etiqueta, error, sacudir = 0, icono, esPassword, ref, onFocus, onBlur, ...props }: CampoTextoProps) {
  const [enfocado, setEnfocado] = useState(false);
  const [oculto, setOculto] = useState(true);
  const { temblar, estiloTemblor } = useTemblor();

  useEffect(() => {
    if (error && sacudir > 0) temblar();
    // Solo debe temblar cuando se intenta enviar de nuevo (cambia `sacudir`).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sacudir]);

  const borde = error ? 'border-rose-400' : enfocado ? 'border-indigo-400' : 'border-white/15';

  return (
    <View className="gap-1.5">
      <Texto peso="semibold" className="ml-1 text-xs uppercase tracking-wider text-white/60">
        {etiqueta}
      </Texto>
      <Animated.View style={estiloTemblor}>
        <View className={`h-14 flex-row items-center rounded-2xl border-2 bg-white/10 px-4 ${borde}`}>
          {icono ? <View className="mr-3">{icono}</View> : null}
          <TextInput
            ref={ref}
            placeholderTextColor={colores.texto.tenue}
            selectionColor={colores.acento.naranja}
            secureTextEntry={esPassword && oculto}
            onFocus={(e) => {
              setEnfocado(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setEnfocado(false);
              onBlur?.(e);
            }}
            style={{ flex: 1, color: '#fff', fontFamily: familias.medium, fontSize: 16, height: '100%' }}
            accessibilityLabel={etiqueta}
            {...props}
          />
          {esPassword ? (
            <Pressable
              onPress={() => setOculto((o) => !o)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={oculto ? 'Mostrar contraseña' : 'Ocultar contraseña'}
            >
              <Texto className="text-lg">{oculto ? '👁️' : '🙈'}</Texto>
            </Pressable>
          ) : null}
        </View>
      </Animated.View>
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
