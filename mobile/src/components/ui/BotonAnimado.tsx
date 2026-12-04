import type { LucideIcon } from './iconos';
import { useRef, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { colores, TRAZO_ICONO } from '../../theme';
import { Presionable } from './Presionable';
import { Texto } from './Texto';

type Variante = 'principal' | 'secundario' | 'fantasma' | 'peligro';

const PAUSA_ENTRE_TOQUES_MS = 600;

interface Props {
  titulo: string;
  onPress?: () => void;
  variante?: Variante;
  cargando?: boolean;
  deshabilitado?: boolean;
  /** Ícono de lucide (se pinta del color del texto). */
  icono?: LucideIcon;
  /** Elemento propio en lugar del ícono (p. ej. el logo de Google). */
  adorno?: ReactNode;
  className?: string;
  /** Alto compacto (40 dp) para acciones dentro de tarjetas. */
  compacto?: boolean;
}

const ESTILO: Record<Variante, { caja: string; color: string }> = {
  // Único botón con color: la acción principal de cada pantalla.
  principal: { caja: 'bg-acento-boton', color: colores.sobreAcento },
  secundario: { caja: 'border border-borde', color: colores.texto },
  fantasma: { caja: '', color: colores.acento },
  peligro: { caja: 'border border-peligro/40', color: colores.peligro },
};

/**
 * Botón de la app: sólido de acento (principal), con borde fino (secundario),
 * solo texto (fantasma) o de peligro. 48 dp de alto, esquinas de 10 dp.
 */
export function BotonAnimado({
  titulo,
  onPress,
  variante = 'principal',
  cargando = false,
  deshabilitado = false,
  icono: Icono,
  adorno,
  className = '',
  compacto = false,
}: Props) {
  const estilo = ESTILO[variante];
  const inactivo = deshabilitado || cargando;

  // `cargando` llega un render después del toque: este candado ignora de inmediato un segundo toque.
  const ultimoToque = useRef(0);
  const alPresionar = () => {
    const ahora = Date.now();
    if (ahora - ultimoToque.current < PAUSA_ENTRE_TOQUES_MS) return;
    ultimoToque.current = ahora;
    onPress?.();
  };

  return (
    <Presionable
      onPress={alPresionar}
      disabled={inactivo}
      vibrar={!inactivo}
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: inactivo, busy: cargando }}
      className={`rounded-[10px] ${estilo.caja} ${deshabilitado ? 'opacity-40' : ''} ${className}`}
    >
      <View className={`flex-row items-center justify-center gap-2 px-4 ${compacto ? 'h-11' : 'h-12'}`}>
        {cargando ? (
          <ActivityIndicator size="small" color={estilo.color} />
        ) : (
          <>
            {adorno}
            {Icono ? <Icono size={18} color={estilo.color} strokeWidth={TRAZO_ICONO} /> : null}
            <Texto variante="cuerpo" peso="semibold" style={{ color: estilo.color }} numberOfLines={1}>
              {titulo}
            </Texto>
          </>
        )}
      </View>
    </Presionable>
  );
}
