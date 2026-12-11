import { useCallback, useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores, TRAZO_ICONO } from '../../theme';
import { X } from './iconos';
import { Texto } from './Texto';

interface Props {
  /** Título del encabezado fijo (a la izquierda; la X para cerrar va a la derecha). */
  titulo?: string;
  /** Se llama DESPUÉS de que la hoja terminó de bajar (p. ej. navigation.goBack). */
  onCerrada: () => void;
  /** Se llama cuando la hoja ya se mostró (p. ej. para enfocar un campo). */
  onAbierta?: () => void;
  /** false = el contenido trae su propia lista con scroll (p. ej. una FlatList). */
  conScroll?: boolean;
  /** Contenido; si es función, recibe `cerrar` para cerrar la hoja con animación. */
  children: ReactNode | ((cerrar: () => void) => ReactNode);
}

const COLOR_HOJA = '#16161A';
/** Lo que tarda la animación "slide" del Modal al bajar. */
const DURACION_SALIDA = 280;

/**
 * Hoja inferior de toda la app sobre el Modal nativo de React Native (simple y robusto en iPhone y
 * Android). Todo con StyleSheet, nada con className:
 * - backdrop oscuro a pantalla completa que cierra al tocar;
 * - hoja opaca anclada abajo, esquinas de 24, padding de 20 y el área segura de abajo, máximo 90 %;
 * - encabezado fijo con el título y la X (44 dp);
 * - contenido en ScrollView; KeyboardAvoidingView ("padding" en iOS y "height" en Android).
 */
export function HojaInferior({ titulo, onCerrada, onAbierta, conScroll = true, children }: Props) {
  const { bottom } = useSafeAreaInsets();
  const [visible, setVisible] = useState(true);
  const cerrando = useRef(false);

  const cerrar = useCallback(() => {
    if (cerrando.current) return;
    cerrando.current = true;
    setVisible(false);
    // onDismiss solo existe en iOS: se espera a que termine la animación en ambas plataformas.
    setTimeout(onCerrada, DURACION_SALIDA);
  }, [onCerrada]);

  const contenido = typeof children === 'function' ? children(cerrar) : children;

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={cerrar} onShow={onAbierta}>
      <GestureHandlerRootView style={styles.lleno}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.lleno}>
          <View style={styles.contenedor}>
            <Pressable style={[StyleSheet.absoluteFill, styles.fondo]} onPress={cerrar} accessibilityRole="button" accessibilityLabel="Cerrar" />
            <View style={[styles.hoja, { paddingBottom: Math.max(bottom, 16) + 4 }]}>
              <View style={styles.encabezado}>
                <View style={styles.titulo}>
                  {titulo ? (
                    <Texto variante="titulo" numberOfLines={2}>
                      {titulo}
                    </Texto>
                  ) : null}
                </View>
                <Pressable onPress={cerrar} hitSlop={4} accessibilityRole="button" accessibilityLabel="Cerrar" style={styles.botonCerrar}>
                  <X size={22} color={colores.texto} strokeWidth={TRAZO_ICONO} />
                </Pressable>
              </View>
              {conScroll ? (
                <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                  {contenido}
                </ScrollView>
              ) : (
                <View style={styles.sinScroll}>{contenido}</View>
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  lleno: { flex: 1 },
  contenedor: { flex: 1, justifyContent: 'flex-end' },
  fondo: { backgroundColor: 'rgba(0,0,0,0.6)' },
  hoja: {
    width: '100%',
    maxHeight: '90%',
    backgroundColor: COLOR_HOJA,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colores.borde,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  encabezado: { flexDirection: 'row', alignItems: 'center', minHeight: 44, marginBottom: 8, gap: 8 },
  titulo: { flex: 1 },
  botonCerrar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  sinScroll: { flexShrink: 1 },
});
