import { AnimatePresence, MotiView } from 'moti';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { BotonAnimado, Celebracion, HojaInferior, Texto, useTemblor } from '../../components/ui';
import { haptica } from '../../hooks/haptica';
import { useUnirseViaje } from '../../hooks/useViajes';
import type { PantallaRaiz } from '../../navigation/tipos';
import { codigoSchema } from '../../schemas/viajeSchemas';
import { familias, transicion } from '../../theme';
import type { ViajeResumen } from '../../types/dtos';

/**
 * "Unirme con código": hoja inferior que sube con resorte y se cierra arrastrándola.
 * Si el código es inválido, el campo tiembla; al unirse, se muestra la celebración con confeti.
 */
export function UnirseScreen({ navigation }: PantallaRaiz<'Unirse'>) {
  const unirse = useUnirseViaje();
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [viaje, setViaje] = useState<ViajeResumen | null>(null);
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
    <HojaInferior onCerrada={() => navigation.goBack()}>
      {(cerrar) => (
        <AnimatePresence exitBeforeEnter>
          {viaje ? (
            <MotiView key="ok" from={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={transicion({ type: 'spring', damping: 16 })}>
              <Celebracion titulo="¡Ya estás dentro!" subtitulo={`Te uniste a "${viaje.nombre}"`} />
              <View className="mt-4 gap-3">
                <BotonAnimado
                  titulo="Ver el viaje"
                  onPress={() => navigation.replace('Viaje', { screen: 'DetalleViaje', params: { id: viaje.id } })}
                />
                <BotonAnimado titulo="Listo" variante="claro" onPress={cerrar} className="border border-slate-200" />
              </View>
            </MotiView>
          ) : (
            <MotiView key="form" from={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={transicion({ type: 'timing', duration: 200 })}>
              <Texto peso="bold" className="text-xl text-slate-800">
                Unirme con código
              </Texto>
              <Texto className="mb-5 mt-1 text-sm text-slate-500">Pídele el código de 6 caracteres al organizador.</Texto>

              <Animated.View style={estiloTemblor}>
                <TextInput
                  value={codigo}
                  onChangeText={(t) => {
                    setCodigo(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
                    setError(null);
                  }}
                  placeholder="Ej. MZT8K2"
                  placeholderTextColor="#cbd5e1"
                  autoCapitalize="characters"
                  autoCorrect={false}
                  autoFocus
                  maxLength={6}
                  returnKeyType="go"
                  onSubmitEditing={enviar}
                  accessibilityLabel="Código de invitación"
                  className={`h-16 rounded-2xl border-2 text-center ${error ? 'border-rose-400' : 'border-slate-200'}`}
                  style={{
                    fontFamily: familias.extrabold,
                    fontSize: 26,
                    letterSpacing: 8,
                    color: error ? '#f43f5e' : '#1e293b',
                  }}
                />
              </Animated.View>
              {error ? (
                <MotiView from={{ opacity: 0, translateY: -4 }} animate={{ opacity: 1, translateY: 0 }}>
                  <Texto peso="medium" className="mt-2 text-center text-sm text-rose-500">
                    {error}
                  </Texto>
                </MotiView>
              ) : null}

              <BotonAnimado
                titulo="Unirme"
                variante="secundario"
                onPress={enviar}
                deshabilitado={codigo.length < 6}
                cargando={unirse.isPending}
                className="mt-5"
              />
            </MotiView>
          )}
        </AnimatePresence>
      )}
    </HojaInferior>
  );
}
