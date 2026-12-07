import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { BotonAnimado, BotonIcono, Encabezado, EstadoVacio, Fondo, Presionable, Skeleton, Texto } from '../../components/ui';
import { ArrowUpDown, Check, CloudOff, WifiOff } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useTiposCambio } from '../../hooks/useMonedas';
import type { PantallaRaiz } from '../../navigation/tipos';
import { useAppStore } from '../../store/appStore';
import { colores, familias, MAX_ESCALA_LETRA, TRAZO_ICONO } from '../../theme';
import { pesos } from '../../utils/formato';
import { convertir, formatoMoneda, MONEDAS, NOMBRE_MONEDA, textoAMonto, type Moneda } from '../../utils/monedas';

function ElegirMoneda({ valor, onCambiar, titulo }: { valor: Moneda; onCambiar: (m: Moneda) => void; titulo: string }) {
  return (
    <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup" accessibilityLabel={titulo}>
      {MONEDAS.map((m) => {
        const elegida = m === valor;
        return (
          <Presionable
            key={m}
            onPress={() => {
              haptica.seleccion();
              onCambiar(m);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: elegida }}
            accessibilityLabel={NOMBRE_MONEDA[m]}
            className={`items-center rounded-full border px-3.5 py-1.5 ${elegida ? 'border-acento bg-acento/10' : 'border-borde'}`}
          >
            <Texto peso="semibold" className={elegida ? 'text-acento' : 'text-texto-2'}>
              {m}
            </Texto>
          </Presionable>
        );
      })}
    </View>
  );
}

function fechaHora(iso: string): string {
  return format(new Date(iso.endsWith('Z') ? iso : `${iso}Z`), "d MMM yyyy, HH:mm", { locale: es });
}

/**
 * Convertidor de monedas (RF-21) con el tipo de cambio del día. Desde el formulario de gasto
 * (desdeGasto) ofrece usar el resultado en pesos como monto del gasto.
 */
export function ConvertidorScreen({ navigation, route }: PantallaRaiz<'Convertidor'>) {
  const desdeGasto = route.params?.desdeGasto ?? false;
  const tipos = useTiposCambio();
  const usarMonto = useAppStore((s) => s.usarMonto);
  const [texto, setTexto] = useState(route.params?.monto ?? '100');
  const [de, setDe] = useState<Moneda>('USD');
  const [a, setA] = useState<Moneda>('MXN');

  // Giro del botón al invertir: confirma que se intercambiaron las dos monedas.
  const giro = useSharedValue(0);
  const estiloGiro = useAnimatedStyle(() => ({ transform: [{ rotate: `${giro.value}deg` }] }));
  const invertir = () => {
    haptica.seleccion();
    giro.value = withTiming(giro.value + 180, { duration: 250 });
    setDe(a);
    setA(de);
  };

  const monto = textoAMonto(texto);
  const t = tipos.data;
  const resultado = t && monto !== null ? convertir(monto, de, a, t.tasas) : null;
  const enPesos = t && monto !== null ? convertir(monto, de, 'MXN', t.tasas) : null;
  const unidad = t ? convertir(1, de, a, t.tasas) : null;

  const usar = () => {
    if (enPesos === null) return;
    haptica.exito();
    usarMonto((Math.round(enPesos * 100) / 100).toFixed(2));
    navigation.goBack();
  };

  return (
    <Fondo>
      <Encabezado titulo="Convertidor" tipoAtras="cerrar" onAtras={() => navigation.goBack()} />
      {tipos.isPending ? (
        <View className="gap-3 px-5 pt-2" accessibilityLabel="Cargando el tipo de cambio">
          <Skeleton alto={150} redondeo={12} />
          <Skeleton alto={150} redondeo={12} />
        </View>
      ) : tipos.isError ? (
        <View className="flex-1 justify-center px-5 pb-20">
          <EstadoVacio
            icono={WifiOff}
            titulo="Aún no hay tipo de cambio"
            descripcion="Se necesita internet la primera vez para descargarlo. Después funciona sin conexión con el último guardado."
            accion={{ titulo: 'Reintentar', onPress: () => tipos.refetch() }}
          />
        </View>
      ) : (
        <KeyboardAvoidingView behavior="padding" className="flex-1">
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
            <View className="gap-3 rounded-xl border border-borde bg-superficie p-4">
              <Texto variante="etiqueta">Tengo</Texto>
              <View className="flex-row items-center gap-2">
                <TextInput
                  value={texto}
                  onChangeText={setTexto}
                  keyboardType="decimal-pad"
                  maxLength={12}
                  selectTextOnFocus
                  placeholder="0"
                  placeholderTextColor={colores.texto3}
                  selectionColor={colores.acento}
                  cursorColor={colores.acento}
                  maxFontSizeMultiplier={MAX_ESCALA_LETRA}
                  accessibilityLabel={`Monto en ${NOMBRE_MONEDA[de]}`}
                  className="min-h-[52px] flex-1"
                  style={{ fontFamily: familias.semibold, fontSize: 32, color: monto === null && texto ? colores.peligro : colores.texto }}
                />
                <Texto variante="subtitulo" className="text-texto-2">
                  {de}
                </Texto>
              </View>
              {monto === null && texto ? (
                <Texto variante="secundario" className="text-peligro">
                  Escribe un monto válido, con hasta 2 decimales.
                </Texto>
              ) : null}
              <ElegirMoneda valor={de} onCambiar={(m) => (m === a ? invertir() : setDe(m))} titulo="Moneda de origen" />
            </View>

            <View className="z-10 -my-3 items-center">
              <Animated.View style={estiloGiro}>
                <BotonIcono onPress={invertir} etiqueta="Invertir monedas" conBorde>
                  <ArrowUpDown size={20} color={colores.acento} strokeWidth={TRAZO_ICONO} />
                </BotonIcono>
              </Animated.View>
            </View>

            <View className="gap-3 rounded-xl border border-borde bg-superficie p-4">
              <Texto variante="etiqueta">Equivale a</Texto>
              <Texto
                peso="semibold"
                style={{ fontSize: 32, lineHeight: 40 }}
                numberOfLines={1}
                adjustsFontSizeToFit
                accessibilityLiveRegion="polite"
                accessibilityLabel={resultado !== null ? `Equivale a ${formatoMoneda(resultado, a)}` : 'Sin resultado'}
              >
                {resultado !== null ? formatoMoneda(resultado, a) : '—'}
              </Texto>
              <ElegirMoneda valor={a} onCambiar={(m) => (m === de ? invertir() : setA(m))} titulo="Moneda de destino" />
            </View>

            {unidad !== null && de !== a ? (
              <Texto variante="secundario" className="mt-4 text-center">
                1 {de} = {formatoMoneda(unidad, a)}
              </Texto>
            ) : null}

            {t ? (
              <View className="mt-4 flex-row items-start justify-center gap-2">
                {t.desactualizado ? <CloudOff size={16} color={colores.texto3} strokeWidth={TRAZO_ICONO} /> : null}
                <Texto variante="secundario" className="shrink text-center">
                  Actualizado: {fechaHora(t.actualizadoEn)}
                  {t.desactualizado ? '\nSin conexión: se usa el último tipo de cambio guardado.' : ''}
                </Texto>
              </View>
            ) : null}

            {desdeGasto && de !== 'MXN' && enPesos !== null && enPesos > 0 ? (
              <BotonAnimado titulo={`Usar ${pesos(enPesos)} en el gasto`} icono={Check} onPress={usar} className="mt-6" />
            ) : null}
            <Texto variante="secundario" className="mt-6 text-center text-texto-3">
              Tipo de cambio de referencia del Banco Central Europeo.
            </Texto>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </Fondo>
  );
}
