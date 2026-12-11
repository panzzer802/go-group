import type { ReactNode } from 'react';
import { View } from 'react-native';

import { colores, TRAZO_ICONO } from '../../theme';
import type { Miembro, ViajeDetalle } from '../../types/dtos';
import { Avatar, BotonAnimado, BotonIcono, Presionable, Texto } from '../ui';
import { MAX_INTEGRANTES } from './Invitacion';
import { ChevronRight, Crown, LogOut, Megaphone, Pencil, Trash2, UserMinus, Users, type LucideIcon } from '../ui/iconos';


function FilaMiembro({ miembro, esYo, puedeQuitar, onQuitar, onHacerOrganizador }: { miembro: Miembro; esYo: boolean; puedeQuitar: boolean; onQuitar: () => void; onHacerOrganizador: () => void }) {
  return (
    <View className="flex-row items-center gap-3 py-2.5">
      <Avatar animal={miembro.avatarAnimal} fotoUrl={miembro.fotoUrl} accesorios={miembro.avatarAccesorios} tamano={40} />
      <View className="min-w-0 flex-1">
        <Texto numberOfLines={1}>
          {miembro.nombre}
          {esYo ? <Texto className="text-texto-2"> (tú)</Texto> : null}
        </Texto>
        <Texto variante="secundario">{miembro.rolEnViaje === 'Organizador' ? 'Organizador' : 'Participante'}</Texto>
      </View>
      {puedeQuitar ? (
        <BotonIcono onPress={onHacerOrganizador} etiqueta={`Hacer organizador a ${miembro.nombre}`}>
          <Crown size={18} color={colores.acento} strokeWidth={TRAZO_ICONO} />
        </BotonIcono>
      ) : null}
      {puedeQuitar ? (
        <BotonIcono onPress={onQuitar} etiqueta={`Quitar a ${miembro.nombre}`}>
          <UserMinus size={18} color={colores.peligro} strokeWidth={TRAZO_ICONO} />
        </BotonIcono>
      ) : null}
    </View>
  );
}

interface Props {
  viaje: ViajeDetalle;
  miId: number;
  onEditar: () => void;
  onEliminar: () => void;
  onSalir: () => void;
  onQuitar: (m: Miembro) => void;
  onHacerOrganizador: (m: Miembro) => void;
  onPaseLista: () => void;
  ocupado: boolean;
}

/** Fila tocable de una sección: ícono, título, detalle opcional y flecha. */
function FilaMenu({ icono: Icono, titulo, detalle, onPress, ultima = false }: { icono: LucideIcon; titulo: string; detalle?: string; onPress: () => void; ultima?: boolean }) {
  return (
    <Presionable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={detalle ? `${titulo}, ${detalle}` : titulo}
      className={`flex-row items-center gap-3 py-3.5 ${ultima ? '' : 'border-b border-borde'}`}
    >
      <Icono size={20} color={colores.acento} strokeWidth={TRAZO_ICONO} />
      <Texto className="flex-1">{titulo}</Texto>
      {detalle ? <Texto variante="secundario">{detalle}</Texto> : null}
      <ChevronRight size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
    </Presionable>
  );
}

/** Sección con título y tarjeta. */
function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <View>
      <Texto variante="etiqueta" className="mb-2">
        {titulo}
      </Texto>
      <View className="rounded-xl border border-borde bg-superficie px-4">{children}</View>
    </View>
  );
}

/**
 * Pestaña "Más", en secciones: Grupo (integrantes, pase de lista, votaciones), Dinero (gastos y
 * vaca) y Viaje (equipaje y ajustes). El código y el QR están en el botón "Compartir" de arriba.
 */
export function PestanaMas({ viaje, miId, onEditar, onEliminar, onSalir, onQuitar, onHacerOrganizador, onPaseLista, ocupado }: Props) {
  const soyOrganizador = viaje.miRol === 'Organizador';
  const grupal = viaje.tipo === 'Grupal';
  return (
    <View className="gap-7">
      {grupal ? (
        <Seccion titulo="Grupo">
          <View className="border-b border-borde pb-1 pt-3">
            <View className="flex-row items-center gap-3">
              <Users size={20} color={colores.acento} strokeWidth={TRAZO_ICONO} />
              <Texto className="flex-1">Integrantes</Texto>
              <Texto variante="secundario">
                {viaje.miembros.length}/{MAX_INTEGRANTES}
              </Texto>
            </View>
            {viaje.miembros.map((m) => (
              <FilaMiembro key={m.usuarioId} miembro={m} esYo={m.usuarioId === miId} puedeQuitar={soyOrganizador && m.usuarioId !== miId} onQuitar={() => onQuitar(m)} onHacerOrganizador={() => onHacerOrganizador(m)} />
            ))}
          </View>
          <FilaMenu icono={Megaphone} titulo="Pase de lista" onPress={onPaseLista} ultima />
        </Seccion>
      ) : null}

      {/* Gastos y vaca están en la pestaña Gastos; votaciones y equipaje, en la pestaña Grupo. */}
      {soyOrganizador ? (
        <Seccion titulo="Viaje">
          <FilaMenu icono={Pencil} titulo="Ajustes del viaje" detalle={grupal ? `${viaje.numeroPersonas ?? 1} personas` : undefined} onPress={onEditar} ultima />
        </Seccion>
      ) : null}

      {soyOrganizador ? (
        <BotonAnimado titulo="Eliminar viaje" icono={Trash2} variante="peligro" onPress={onEliminar} cargando={ocupado} />
      ) : (
        <BotonAnimado titulo="Salir del viaje" icono={LogOut} variante="peligro" onPress={onSalir} cargando={ocupado} />
      )}
    </View>
  );
}
