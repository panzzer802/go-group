import { Eye, EyeOff, type LucideIcon } from './iconos';
import { useEffect, useState, type ComponentRef, type Ref } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { colores, familias, MAX_ESCALA_LETRA, TRAZO_ICONO } from '../../theme';
import { Texto } from './Texto';
import { useTemblor } from './useTemblor';

export interface CampoTextoProps extends TextInputProps {
  etiqueta: string;
  error?: string;
  /** Cambia este número (p. ej. submitCount) para volver a hacer temblar el campo con error. */
  sacudir?: number;
  icono?: LucideIcon;
  /** Muestra el botón para ver u ocultar la contraseña. */
  esPassword?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

/** Campo de texto con etiqueta, borde fino (acento al enfocar, peligro con error) y temblor al fallar. */
export function CampoTexto({ etiqueta, error, sacudir = 0, icono: Icono, esPassword, ref, onFocus, onBlur, ...props }: CampoTextoProps) {
  const [enfocado, setEnfocado] = useState(false);
  const [oculto, setOculto] = useState(true);
  const { temblar, estiloTemblor } = useTemblor();

  useEffect(() => {
    if (error && sacudir > 0) temblar();
    // Solo debe temblar cuando se intenta enviar de nuevo (cambia `sacudir`).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sacudir]);

  const borde = error ? 'border-peligro' : enfocado ? 'border-acento' : 'border-borde';
  const colorIcono = enfocado ? colores.texto : colores.texto3;

  return (
    <View className="gap-2">
      <Texto variante="etiqueta">{etiqueta}</Texto>
      <Animated.View style={estiloTemblor}>
        <View className={`h-12 flex-row items-center gap-3 rounded-xl border bg-superficie px-3.5 ${borde}`}>
          {Icono ? <Icono size={18} color={colorIcono} strokeWidth={TRAZO_ICONO} /> : null}
          <TextInput
            ref={ref}
            placeholderTextColor={colores.texto3}
            selectionColor={colores.acento}
            cursorColor={colores.acento}
            secureTextEntry={esPassword && oculto}
            maxFontSizeMultiplier={MAX_ESCALA_LETRA}
            onFocus={(e) => {
              setEnfocado(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setEnfocado(false);
              onBlur?.(e);
            }}
            style={{ flex: 1, color: colores.texto, fontFamily: familias.regular, fontSize: 15, height: '100%', paddingVertical: 0 }}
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
              {oculto ? (
                <Eye size={18} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
              ) : (
                <EyeOff size={18} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
              )}
            </Pressable>
          ) : null}
        </View>
      </Animated.View>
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
