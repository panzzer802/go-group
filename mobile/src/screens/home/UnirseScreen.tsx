import { Check } from '../../components/ui/iconos';
import { useRef, useState, type ComponentRef } from 'react';
import { TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';

import { BotonAnimado, HojaInferior, Texto, useTemblor } from '../../components/ui';
import { haptica } from '../../hooks/haptica';
import { useUnirseViaje } from '../../hooks/useViajes';
import type { PantallaRaiz } from '../../navigation/tipos';
import { codigoSchema } from '../../schemas/viajeSchemas';
import { colores, familias, MAX_ESCALA_LETRA } from '../../theme';
import type { ViajeResumen } from '../../types/dtos';

/**
 * "Unirme con código": ventana centrada que sube con el teclado (antes era una hoja inferior y
 * quedaba muy abajo). El campo se enfoca cuando la ventana termina de aparecer.
 * Si el código es inválido, el campo tiembla; al unirse se muestra una confirmación sencilla.
 */
export function UnirseScreen({ navigation, route }: PantallaRaiz<'Unirse'>) {
  const unirse = useUnirseViaje();
  const [codigo, setCodigo] = useState(route.params?.codigo ?? '');
  const [error, setError] = useState<string | null>(null);
  const [viaje, setViaje] = useState<ViajeResumen | null>(null);
  const campo = useRef<ComponentRef<typeof TextInput>>(null);
  const { temblar, estiloTemblor } = useTemblor();

  const fallar = (mensaje: string) => {
    setError(mensaje);
    temblar();
    haptica.error();
  };

  const enviar = () => {
    const resultado = codigoSchema.safeParse(codigo);
    if (!resultado.success) return fallar(resultado.error.issues[0]?.message ?? 'Código inválido.');
    unirse.mutate(resultado.data, {
      onSuccess: (v) => {
        haptica.exito();
        setViaje(v);
      },
      onError: (e) => fallar(e.message),
    });
  };

  return (
    <HojaInferior titulo={viaje ? undefined : 'Unirme con código'} onCerrada={() => navigation.goBack()} onAbierta={() => { if (!route.params?.codigo) campo.current?.focus(); }}>
      {(cerrar) =>
        viaje ? (
          <Animated.View key="ok" entering={FadeIn.duration(250)} className="items-center">
            <Animated.View style={{ backgroundColor: 'rgba(85,148,247,0.10)' }}
              entering={ZoomIn.duration(300)}
              className="mb-4 h-14 w-14 items-center justify-center rounded-full border border-acento/40"
            >
              <Check size={26} color={colores.acento} strokeWidth={2} />
            </Animated.View>
            <Texto variante="titulo" className="text-center">
              Ya estás dentro
            </Texto>
            <Texto variante="secundario" className="mt-1 text-center" numberOfLines={2}>
              Te uniste a "{viaje.nombre}"
            </Texto>
            <View className="mt-6 gap-3 self-stretch">
              <BotonAnimado titulo="Ver el viaje" onPress={() => navigation.replace('Viaje', { screen: 'DetalleViaje', params: { id: viaje.id } })} />
              <BotonAnimado titulo="Listo" variante="secundario" onPress={cerrar} />
            </View>
          </Animated.View>
        ) : (
          <Animated.View key="form" exiting={FadeOut.duration(150)}>
            <Texto variante="secundario" className="mb-5">
              Pídele el código de 6 caracteres al organizador.
            </Texto>

            <Animated.View style={estiloTemblor}>
              <TextInput
                ref={campo}
                value={codigo}
                onChangeText={(t) => {
                  setCodigo(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
                  setError(null);
                }}
                placeholder="Código"
                placeholderTextColor={colores.texto3}
                selectionColor={colores.acento}
                cursorColor={colores.acento}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={6}
                maxFontSizeMultiplier={MAX_ESCALA_LETRA}
                returnKeyType="go"
                onSubmitEditing={enviar}
                accessibilityLabel="Código de invitación"
                className={`h-14 rounded-xl border bg-fondo text-center ${error ? 'border-peligro' : 'border-borde'}`}
                style={{ fontFamily: familias.semibold, fontSize: 24, letterSpacing: 6, color: colores.texto, paddingVertical: 0 }}
              />
            </Animated.View>
            {error ? (
              <Animated.View entering={FadeIn.duration(200)}>
                <Texto variante="secundario" className="mt-2 text-center text-peligro">
                  {error}
                </Texto>
              </Animated.View>
            ) : null}

            <BotonAnimado
              titulo="Unirme"
              onPress={enviar}
              deshabilitado={codigo.length < 6}
              cargando={unirse.isPending}
              className="mt-5"
            />
          </Animated.View>
        )
      }
    </HojaInferior>
  );
}
