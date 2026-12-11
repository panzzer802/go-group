import type { ReactNode } from 'react';
import { View } from 'react-native';

import { colores, TRAZO_ICONO } from '../../theme';
import type { Miembro, ViajeDetalle } from '../../types/dtos';
import { duracionDias, pesos, rangoFechas } from '../../utils/formato';
import { Avatar, BotonAnimado, BotonIcono, Presionable, Texto } from '../ui';
import { MAX_INTEGRANTES } from './Invitacion';
import { CalendarDays, ChevronRight, Clock, LogOut, Luggage, Megaphone, Pencil, PiggyBank, Receipt, Trash2, UserMinus, Users, Vote, Wallet, type LucideIcon } from '../ui/iconos';


/** Fila "ícono · etiqueta · valor" de la lista de datos del viaje. */
function FilaDato({ icono: Icono, etiqueta, valor, ultima = false }: { icono: LucideIcon; etiqueta: string; valor: string; ultima?: boolean }) {
  return (
    <View className={`flex-row items-center gap-3 py-3.5 ${ultima ? '' : 'border-b border-borde'}`}>
      <Icono size={18} color={colores.texto3} strokeWidth={TRAZO_ICONO} />
      <Texto variante="secundario" className="flex-1">
        {etiqueta}
      </Texto>
      <Texto className="max-w-[60%] text-right" numberOfLines={1}>
        {valor}
      </Texto>
    </View>
  );
}

function FilaMiembro({ miembro, esYo, puedeQuitar, onQuitar }: { miembro: Miembro; esYo: boolean; puedeQuitar: boolean; onQuitar: () => void }) {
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
  onVaca: () => void;
  onPaseLista: () => void;
  onEquipaje: () => void;
  onVotaciones: () => void;
  onGastos: () => void;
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
export function PestanaMas({ viaje, miId, onEditar, onEliminar, onSalir, onQuitar, onVaca, onPaseLista, onEquipaje, onVotaciones, onGastos, ocupado }: Props) {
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
              <FilaMiembro key={m.usuarioId} miembro={m} esYo={m.usuarioId === miId} puedeQuitar={soyOrganizador && m.usuarioId !== miId} onQuitar={() => onQuitar(m)} />
            ))}
          </View>
          <FilaMenu icono={Megaphone} titulo="Pase de lista" onPress={onPaseLista} />
          <FilaMenu icono={Vote} titulo="Votaciones" onPress={onVotaciones} ultima />
        </Seccion>
      ) : null}

      <Seccion titulo="Dinero">
        <FilaMenu icono={Receipt} titulo="Gastos" onPress={onGastos} ultima={!grupal} />
        {grupal ? <FilaMenu icono={PiggyBank} titulo="Vaca" detalle={viaje.vaca ? `${viaje.vaca.aportaron} de ${viaje.vaca.total}` : undefined} onPress={onVaca} ultima /> : null}
      </Seccion>

      <Seccion titulo="Viaje">
        <FilaMenu icono={Luggage} titulo="Lista de equipaje" onPress={onEquipaje} />
        <FilaDato icono={CalendarDays} etiqueta="Fechas" valor={rangoFechas(viaje.fechaInicio, viaje.fechaFin)} />
        <FilaDato icono={Clock} etiqueta="Duración" valor={`${duracionDias(viaje.fechaInicio, viaje.fechaFin)} días`} />
        <FilaDato
          icono={Wallet}
          etiqueta={grupal ? 'Presupuesto por persona' : 'Presupuesto'}
          valor={viaje.presupuestoPorPersona === null ? 'Sin presupuesto' : pesos(viaje.presupuestoPorPersona)}
          ultima={!soyOrganizador}
        />
        {soyOrganizador ? <FilaMenu icono={Pencil} titulo="Editar viaje" onPress={onEditar} ultima /> : null}
      </Seccion>

      {soyOrganizador ? (
        <BotonAnimado titulo="Eliminar viaje" icono={Trash2} variante="peligro" onPress={onEliminar} cargando={ocupado} />
      ) : (
        <BotonAnimado titulo="Salir del viaje" icono={LogOut} variante="peligro" onPress={onSalir} cargando={ocupado} />
      )}
    </View>
  );
}
