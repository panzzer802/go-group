import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Polygon, Text as SvgText } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { BotonAnimado, BotonIcono, CampoTexto, Encabezado, Fondo, Presionable, Texto } from '../../components/ui';
import { Dices, Plus, X } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import type { PantallaRaiz } from '../../navigation/tipos';
import { opcionRuletaSchema, type OpcionRuletaForm } from '../../schemas/votacionSchemas';
import { colores, familias, TRAZO_ICONO } from '../../theme';

const MIN = 2;
const MAX = 12;
const VUELTAS = 5;
const DURACION_MS = 3600;
// Dos tonos neutros alternados y el acento solo para la rebanada ganadora (estilo minimalista).
const TONOS = ['#1C1C21', '#26262C'];

/** Ruta SVG de una rebanada que empieza arriba (−90°) y gira en sentido horario. */
function rebanada(cx: number, r: number, i: number, n: number): string {
  if (n === 1) return `M ${cx} ${cx - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cx - r} Z`;
  const a0 = ((i / n) * 360 - 90) * (Math.PI / 180);
  const a1 = (((i + 1) / n) * 360 - 90) * (Math.PI / 180);
  const grande = 360 / n > 180 ? 1 : 0;
  return `M ${cx} ${cx} L ${cx + r * Math.cos(a0)} ${cx + r * Math.sin(a0)} A ${r} ${r} 0 ${grande} 1 ${cx + r * Math.cos(a1)} ${cx + r * Math.sin(a1)} Z`;
}

const recortar = (t: string, max: number) => (t.length > max ? `${t.slice(0, max - 1)}…` : t);

/** La rueda: rebanadas, textos radiales y la ganadora resaltada al terminar. */
function Rueda({ opciones, tamano, ganadora }: { opciones: string[]; tamano: number; ganadora: number | null }) {
  const cx = tamano / 2;
  const r = cx - 2;
  const n = opciones.length;
  const letra = n > 8 ? 11 : 13;
  return (
    <Svg width={tamano} height={tamano}>
      {opciones.map((texto, i) => {
        const centro = ((i + 0.5) / n) * 360 - 90; // ángulo del centro de la rebanada
        const rad = (centro * Math.PI) / 180;
        const tx = cx + r * 0.6 * Math.cos(rad);
        const ty = cx + r * 0.6 * Math.sin(rad);
        const gana = ganadora === i;
        return (
          <G key={`${i}-${texto}`}>
            <Path d={rebanada(cx, r, i, n)} fill={gana ? colores.acento : TONOS[i % 2]} stroke={colores.fondo} strokeWidth={1.5} />
            <SvgText
              x={tx}
              y={ty}
              fill={gana ? colores.sobreAcento : colores.texto}
              fontSize={letra}
              fontFamily={familias.medium}
              textAnchor="middle"
              alignmentBaseline="middle"
              transform={`rotate(${centro} ${tx} ${ty})`}
            >
              {recortar(texto, n > 8 ? 10 : 14)}
            </SvgText>
          </G>
        );
      })}
      <Circle cx={cx} cy={cx} r={14} fill={colores.fondo} stroke={colores.borde} strokeWidth={1} />
    </Svg>
  );
}

/**
 * Ruleta para decidir (RF-16). Se resuelve completa en la app (sin endpoint). El resultado se
 * elige al azar ANTES de girar y la animación solo lo muestra: una rotación con
 * desaceleración en el hilo de UI (withTiming); al terminar vibra y anuncia el resultado.
 * Con "Reducir movimiento" el giro dura 300 ms.
 */
export function RuletaScreen({ navigation, route }: PantallaRaiz<'Ruleta'>) {
  const { width } = useWindowDimensions();
  const tamano = Math.min(width - 56, 320);
  const reducir = useReducedMotion();
  const [opciones, setOpciones] = useState<string[]>(() => (route.params?.opciones ?? ['Tacos', 'Pizza', 'Mariscos']).slice(0, MAX));
  const [girando, setGirando] = useState(false);
  const [ganadora, setGanadora] = useState<number | null>(null);
  const giro = useSharedValue(0);
  const estiloGiro = useAnimatedStyle(() => ({ transform: [{ rotate: `${giro.value}deg` }] }));

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<OpcionRuletaForm>({ resolver: zodResolver(opcionRuletaSchema), defaultValues: { texto: '' } });

  const agregar = handleSubmit(({ texto }) => {
    const limpio = texto.trim();
    if (opciones.length >= MAX) return setError('texto', { message: `Máximo ${MAX} opciones.` });
    if (opciones.some((o) => o.toLowerCase() === limpio.toLowerCase())) return setError('texto', { message: 'Esa opción ya está.' });
    haptica.ligera();
    setOpciones((o) => [...o, limpio]);
    setGanadora(null);
    reset({ texto: '' });
  });

  const quitar = (i: number) => {
    haptica.ligera();
    setOpciones((o) => o.filter((_, k) => k !== i));
    setGanadora(null);
  };

  const terminar = (indice: number) => {
    setGanadora(indice);
    setGirando(false);
    haptica.exito();
  };

  const girar = () => {
    if (opciones.length < MIN || girando) return;
    haptica.media();
    setGanadora(null);
    setGirando(true);
    const n = opciones.length;
    const indice = Math.floor(Math.random() * n);
    const porcion = 360 / n;
    // El puntero está arriba: para que quede sobre el centro de la rebanada `indice`, la rueda
    // debe girar 360 − (indice + 0.5)·porción (más un pequeño desvío para que no caiga siempre al centro).
    const desvio = (Math.random() - 0.5) * porcion * 0.6;
    const destinoEnVuelta = (360 - (indice + 0.5) * porcion + desvio + 360) % 360;
    const actual = giro.value % 360;
    giro.value = actual; // sin saltos: se parte del ángulo visible
    const destino = actual + (reducir ? 0 : VUELTAS * 360) + ((destinoEnVuelta - actual + 360) % 360);
    giro.value = withTiming(destino, { duration: reducir ? 300 : DURACION_MS, easing: Easing.out(Easing.cubic) }, (fin) => {
      if (fin) scheduleOnRN(terminar, indice);
    });
  };

  const resultado = ganadora !== null ? opciones[ganadora] : null;

  return (
    <Fondo>
      <Encabezado titulo="Ruleta" tipoAtras="cerrar" onAtras={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <ScrollView contentContainerClassName="items-center gap-6 px-5 pb-10 pt-2" keyboardShouldPersistTaps="handled">
          <View style={{ width: tamano, height: tamano + 14 }} className="items-center">
            {/* Puntero fijo arriba */}
            <Svg width={24} height={16} style={{ zIndex: 1 }}>
              <Polygon points="0,0 24,0 12,16" fill={colores.acento} />
            </Svg>
            <Animated.View style={[{ width: tamano, height: tamano, marginTop: -2 }, estiloGiro]}>
              {opciones.length >= MIN ? (
                <Rueda opciones={opciones} tamano={tamano} ganadora={ganadora} />
              ) : (
                <View className="flex-1 items-center justify-center rounded-full border border-dashed border-borde">
                  <Texto variante="secundario">Agrega al menos {MIN} opciones</Texto>
                </View>
              )}
            </Animated.View>
          </View>

          <View className="min-h-[56px] items-center justify-center" accessibilityLiveRegion="polite">
            {resultado ? (
              <>
                <Texto variante="etiqueta">Salió</Texto>
                <Texto variante="titulo" className="mt-1 text-center">
                  {resultado}
                </Texto>
              </>
            ) : (
              <Texto variante="secundario">{girando ? 'Girando…' : 'Toca "Girar" para decidir.'}</Texto>
            )}
          </View>

          <View className="w-full">
            <BotonAnimado titulo={girando ? 'Girando…' : 'Girar'} icono={Dices} onPress={girar} deshabilitado={opciones.length < MIN || girando} />
          </View>

          <View className="w-full gap-3">
            <Texto variante="etiqueta">
              Opciones · {opciones.length}/{MAX}
            </Texto>
            <View className="flex-row flex-wrap gap-2">
              {opciones.map((o, i) => (
                <View key={`${i}-${o}`} className="flex-row items-center gap-1 rounded-full border border-borde py-1 pl-3 pr-1">
                  <Texto variante="secundario" className="text-texto">
                    {o}
                  </Texto>
                  <Presionable onPress={() => quitar(i)} disabled={girando} accessibilityRole="button" accessibilityLabel={`Quitar ${o}`} hitSlop={8} className="p-1">
                    <X size={14} color={colores.texto2} strokeWidth={TRAZO_ICONO} />
                  </Presionable>
                </View>
              ))}
            </View>
            <View className="flex-row items-start gap-2">
              <View className="flex-1">
                <Controller
                  control={control}
                  name="texto"
                  render={({ field }) => (
                    <CampoTexto
                      etiqueta="Nueva opción"
                      placeholder="Ej. Hamburguesas"
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      onSubmitEditing={() => agregar()}
                      returnKeyType="done"
                      maxLength={30}
                      error={errors.texto?.message}
                      editable={!girando}
                    />
                  )}
                />
              </View>
              <View className="mt-7">
                <BotonIcono onPress={() => agregar()} etiqueta="Agregar opción" conBorde>
                  <Plus size={20} color={colores.texto} strokeWidth={TRAZO_ICONO} />
                </BotonIcono>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Fondo>
  );
}
