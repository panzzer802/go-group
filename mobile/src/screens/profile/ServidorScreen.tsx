import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { BotonAnimado, CampoTexto, Encabezado, Fondo, Texto } from '../../components/ui';
import { CircleAlert, CircleCheck, RotateCcw, Server, Wifi } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import type { PantallaRaiz } from '../../navigation/tipos';
import { normalizarUrl, URL_DE_FABRICA, useServidorStore } from '../../store/servidorStore';
import { colores, TRAZO_ICONO } from '../../theme';

type Prueba = { estado: 'ok' | 'error'; mensaje: string } | null;

/**
 * Prueba que en esa dirección responda la API de GO-GROUP. Sin sesión, cualquier ruta protegida
 * responde 401 con el formato ApiResponse; eso basta para saber que es nuestra API.
 */
async function probar(url: string): Promise<Prueba> {
  const control = new AbortController();
  const t = setTimeout(() => control.abort(), 6000);
  try {
    const r = await fetch(`${url}/api/ia/usos`, { signal: control.signal });
    const cuerpo = await r.json().catch(() => null);
    if (cuerpo && typeof cuerpo === 'object' && 'success' in cuerpo) return { estado: 'ok', mensaje: 'Conectado a la API de GO-GROUP.' };
    return { estado: 'error', mensaje: `Respondió algo que no es la API de GO-GROUP (HTTP ${r.status}).` };
  } catch {
    return {
      estado: 'error',
      mensaje: 'No responde. Revisa que la laptop y el celular estén en la misma red Wi-Fi y que la API esté encendida.',
    };
  } finally {
    clearTimeout(t);
  }
}

/**
 * Servidor de la API. El APK trae la IP de la laptop con la que se compiló, pero en otra red Wi-Fi
 * (por ejemplo, en la feria) la IP cambia: aquí se escribe la nueva y queda guardada en el celular.
 */
export function ServidorScreen({ navigation }: PantallaRaiz<'Servidor'>) {
  const qc = useQueryClient();
  const actual = useServidorStore((s) => s.url);
  const cambiar = useServidorStore((s) => s.cambiar);
  const restablecer = useServidorStore((s) => s.restablecer);
  const [texto, setTexto] = useState(actual);
  const [error, setError] = useState<string | undefined>();
  const [prueba, setPrueba] = useState<Prueba>(null);
  const [probando, setProbando] = useState(false);

  const leer = () => {
    const url = normalizarUrl(texto);
    if (!url) {
      setError('Escribe una dirección como http://192.168.1.10:5080');
      haptica.error();
    }
    return url;
  };

  const alProbar = async () => {
    const url = leer();
    if (!url) return;
    setProbando(true);
    setPrueba(null);
    const r = await probar(url);
    setProbando(false);
    setPrueba(r);
    if (r?.estado === 'ok') haptica.exito();
    else haptica.error();
  };

  const guardar = async () => {
    const url = leer();
    if (!url) return;
    await cambiar(url);
    haptica.exito();
    await qc.invalidateQueries();
    navigation.goBack();
  };

  const deFabrica = async () => {
    await restablecer();
    setTexto(URL_DE_FABRICA);
    setPrueba(null);
    setError(undefined);
    haptica.seleccion();
    await qc.invalidateQueries();
  };

  return (
    <Fondo>
      <Encabezado titulo="Servidor" onAtras={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
          <View className="flex-row gap-3 rounded-xl border border-borde bg-superficie p-4">
            <Server size={20} color={colores.acento} strokeWidth={TRAZO_ICONO} />
            <Texto variante="secundario" className="flex-1">
              Dirección de la API de GO-GROUP en la red local: la IP de la laptop y el puerto 5080. En la laptop se ve con
              ipconfig (Dirección IPv4).
            </Texto>
          </View>

          <View className="mt-6">
            <CampoTexto
              etiqueta="Dirección del servidor"
              value={texto}
              onChangeText={(t) => {
                setTexto(t);
                setError(undefined);
                setPrueba(null);
              }}
              placeholder="http://192.168.1.10:5080"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              icono={Wifi}
              error={error}
              onSubmitEditing={alProbar}
            />
          </View>

          {prueba ? (
            <Animated.View entering={FadeIn.duration(200)} className="mt-3 flex-row items-center gap-2" accessibilityLiveRegion="polite">
              {prueba.estado === 'ok' ? (
                <CircleCheck size={18} color={colores.exito} strokeWidth={TRAZO_ICONO} />
              ) : (
                <CircleAlert size={18} color={colores.peligro} strokeWidth={TRAZO_ICONO} />
              )}
              <Texto variante="secundario" className={`flex-1 ${prueba.estado === 'ok' ? 'text-exito' : 'text-peligro'}`}>
                {prueba.mensaje}
              </Texto>
            </Animated.View>
          ) : null}

          <View className="mt-6 gap-3">
            <BotonAnimado titulo="Probar conexión" icono={Wifi} variante="secundario" onPress={alProbar} cargando={probando} />
            <BotonAnimado titulo="Guardar" onPress={guardar} />
            {actual !== URL_DE_FABRICA ? (
              <BotonAnimado titulo="Usar la dirección de fábrica" icono={RotateCcw} variante="secundario" onPress={deFabrica} />
            ) : null}
          </View>

          <Texto variante="secundario" className="mt-6 text-center">
            En uso: {actual || 'sin configurar'}
            {URL_DE_FABRICA && actual !== URL_DE_FABRICA ? `\nDe fábrica: ${URL_DE_FABRICA}` : ''}
          </Texto>
        </ScrollView>
      </KeyboardAvoidingView>
    </Fondo>
  );
}
