import * as Linking from 'expo-linking';
import { Share, View } from 'react-native';

import { colores, TRAZO_ICONO } from '../../theme';
import type { Miembro, ViajeDetalle } from '../../types/dtos';
import { duracionDias, pesos, rangoFechas } from '../../utils/formato';
import { Avatar, BotonAnimado, BotonIcono, CodigoQr, Texto } from '../ui';
import { CalendarDays, Coins, Clock, Dices, LogOut, Luggage, Megaphone, MessageCircleQuestion, Pencil, PiggyBank, Share2, Trash2, UserMinus, Wallet, type LucideIcon } from '../ui/iconos';

const MAX_INTEGRANTES = 8;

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

/**
 * Código de invitación con su QR. El QR lleva un enlace que abre GO-GROUP en "Unirme con código"
 * con el código ya escrito (en Expo Go: exp://…/--/unirse; en la app instalada: gogroup://unirse).
 */
function Invitacion({ viaje, codigo }: { viaje: ViajeDetalle; codigo: string }) {
  const enlace = Linking.createURL('unirse', { queryParams: { codigo } });
  const compartir = () =>
    Share.share({
      message: `Únete a mi viaje "${viaje.nombre}" a ${viaje.destino} en GO-GROUP.\nAbre la app, toca "Unirme con código" y escribe: ${codigo}`,
    });
  return (
    <View className="rounded-xl border border-borde bg-superficie p-4">
      <Texto variante="etiqueta">Código de invitación</Texto>
      <Texto
        peso="semibold"
        className="mb-4 mt-2 text-center"
        style={{ fontSize: 28, lineHeight: 34, letterSpacing: 4 }}
        selectable
        accessibilityLabel={`Código ${codigo.split('').join(' ')}`}
      >
        {codigo}
      </Texto>
      <CodigoQr texto={enlace} tamano={200} etiqueta={`Código QR para unirse al viaje con el código ${codigo}`} />
      <Texto variante="secundario" className="mt-3 text-center">
        {viaje.miembros.length >= MAX_INTEGRANTES ? 'El viaje está lleno.' : 'Escanéalo para unirte con el código ya escrito.'}
      </Texto>
      <BotonAnimado titulo="Compartir código" icono={Share2} variante="secundario" compacto onPress={compartir} className="mt-4" />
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
  onRuleta: () => void;
  onVaca: () => void;
  onPaseLista: () => void;
  onEquipaje: () => void;
  onConvertidor: () => void;
  onAsistente: () => void;
  ocupado: boolean;
}

/** Pestaña "Más": herramientas del grupo, datos del viaje, código con QR, integrantes y acciones. */
export function PestanaMas({ viaje, miId, onEditar, onEliminar, onSalir, onQuitar, onRuleta, onVaca, onPaseLista, onEquipaje, onConvertidor, onAsistente, ocupado }: Props) {
  const soyOrganizador = viaje.miRol === 'Organizador';
  const grupal = viaje.tipo === 'Grupal';
  return (
    <View className="gap-6">
      <View className="gap-3">
        {grupal ? (
          <>
            <BotonAnimado titulo={viaje.vaca ? `Vaca · ${viaje.vaca.aportaron} de ${viaje.vaca.total}` : 'Vaca'} icono={PiggyBank} variante="secundario" onPress={onVaca} />
            <BotonAnimado titulo="Pase de lista" icono={Megaphone} variante="secundario" onPress={onPaseLista} />
          </>
        ) : null}
        <BotonAnimado titulo="Lista de equipaje" icono={Luggage} variante="secundario" onPress={onEquipaje} />
        <BotonAnimado titulo="Convertidor de monedas" icono={Coins} variante="secundario" onPress={onConvertidor} />
        <BotonAnimado titulo="Asistente del viaje" icono={MessageCircleQuestion} variante="secundario" onPress={onAsistente} />
        <BotonAnimado titulo="Ruleta para decidir" icono={Dices} variante="secundario" onPress={onRuleta} />
      </View>

      <View className="rounded-xl border border-borde bg-superficie px-4">
        <FilaDato icono={CalendarDays} etiqueta="Fechas" valor={rangoFechas(viaje.fechaInicio, viaje.fechaFin)} />
        <FilaDato icono={Clock} etiqueta="Duración" valor={`${duracionDias(viaje.fechaInicio, viaje.fechaFin)} días`} />
        <FilaDato
          icono={Wallet}
          etiqueta={grupal ? 'Presupuesto por persona' : 'Presupuesto'}
          valor={viaje.presupuestoPorPersona === null ? 'Sin presupuesto' : pesos(viaje.presupuestoPorPersona)}
          ultima
        />
      </View>

      {grupal && viaje.codigoInvitacion ? <Invitacion viaje={viaje} codigo={viaje.codigoInvitacion} /> : null}

      {grupal ? (
        <View>
          <Texto variante="etiqueta" className="mb-1">
            Integrantes · {viaje.miembros.length}/{MAX_INTEGRANTES}
          </Texto>
          {viaje.miembros.map((m) => (
            <FilaMiembro key={m.usuarioId} miembro={m} esYo={m.usuarioId === miId} puedeQuitar={soyOrganizador && m.usuarioId !== miId} onQuitar={() => onQuitar(m)} />
          ))}
        </View>
      ) : null}

      {soyOrganizador ? (
        <View className="gap-3">
          <BotonAnimado titulo="Editar viaje" icono={Pencil} variante="secundario" onPress={onEditar} />
          <BotonAnimado titulo="Eliminar viaje" icono={Trash2} variante="peligro" onPress={onEliminar} cargando={ocupado} />
        </View>
      ) : (
        <BotonAnimado titulo="Salir del viaje" icono={LogOut} variante="peligro" onPress={onSalir} cargando={ocupado} />
      )}
    </View>
  );
}
