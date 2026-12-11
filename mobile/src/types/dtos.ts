/* DTOs que intercambia la app con la API. Deben coincidir con backend/GoGroup.Api/DTOs. */

export type RolGlobal = 'Usuario' | 'Admin';
export type ProveedorAuth = 'Local' | 'Google';
export type TipoViaje = 'Individual' | 'Grupal';
export type RolEnViaje = 'Organizador' | 'Participante';

export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  fotoUrl: string | null;
  avatarAnimal: string | null;
  rol: RolGlobal;
  proveedorAuth: ProveedorAuth;
  /** Accesorios del avatar (opcional: una sesión guardada antes de esta versión no los trae). */
  avatarAccesorios?: string[];
}

export interface AuthRespuesta {
  token: string;
  expiraEn: string; // ISO 8601 (UTC)
  usuario: Usuario;
  /** Demo de invitado: el servidor rechaza cualquier cambio. */
  soloLectura?: boolean;
}

export interface RegistroPeticion {
  nombre: string;
  correo: string;
  password: string;
}

export interface LoginPeticion {
  correo: string;
  password: string;
}

export interface ActualizarPerfilPeticion {
  nombre: string;
  fotoUrl?: string | null;
  avatarAnimal?: string | null;
  /** null o ausente = no cambiar; [] = quitar todos. */
  avatarAccesorios?: string[] | null;
}

export interface ViajeResumen {
  id: number;
  nombre: string;
  destino: string;
  tipo: TipoViaje;
  fechaInicio: string; // yyyy-MM-dd
  fechaFin: string; // yyyy-MM-dd
  presupuestoPorPersona: number | null;
  codigoInvitacion: string | null;
  totalMiembros: number;
  miRol: RolEnViaje;
  /** Progreso de la vaca: integrantes que ya aportaron de un total (null en viajes individuales). */
  vaca: Vaca | null;
  /** Personas que viajan (1 a 8); 1 en viajes individuales. */
  numeroPersonas: number;
}

export interface Vaca {
  aportaron: number;
  total: number;
}

export interface Miembro {
  usuarioId: number;
  nombre: string;
  avatarAnimal: string | null;
  fotoUrl: string | null;
  rolEnViaje: RolEnViaje;
  fechaUnion: string;
  avatarAccesorios?: string[];
}

export interface ViajeDetalle extends ViajeResumen {
  creadoPorId: number;
  fechaCreacion: string;
  miembros: Miembro[];
}

export interface ViajePeticion {
  nombre: string;
  destino: string;
  tipo: TipoViaje;
  fechaInicio: string;
  fechaFin: string;
  presupuestoPorPersona: number | null;
  numeroPersonas?: number;
}

/** Al editar no se cambia el tipo (un viaje grupal con integrantes no puede volverse individual). */
export type EditarViajePeticion = Omit<ViajePeticion, 'tipo'>;

// ---------- Itinerario y notas (semana 3: RF-07, RF-08) ----------

export interface Actividad {
  id: number;
  viajeId: number;
  titulo: string;
  descripcion: string | null;
  /** 'yyyy-MM-dd' */
  fecha: string;
  /** 'HH:mm:ss' o null */
  horaInicio: string | null;
  lugar: string | null;
  costoEstimado: number | null;
  creadoPorId: number;
  creadoPorNombre: string;
  totalNotas: number;
  /** Ubicación para el mapa del día (RF-18); las dos o ninguna. */
  latitud: number | null;
  longitud: number | null;
}

export interface ActividadPeticion {
  titulo: string;
  descripcion: string | null;
  fecha: string;
  horaInicio: string | null;
  lugar: string | null;
  costoEstimado: number | null;
  latitud: number | null;
  longitud: number | null;
}

export interface Nota {
  id: number;
  viajeId: number;
  actividadId: number | null;
  fecha: string | null;
  usuarioId: number;
  usuarioNombre: string;
  contenido: string;
  fechaCreacion: string;
}

/** Notas ligadas a una actividad o a un día del viaje (exactamente uno de los dos). */
export type FiltroNotas = { actividadId: number; fecha?: undefined } | { fecha: string; actividadId?: undefined };

export interface NotaPeticion {
  contenido: string;
  actividadId: number | null;
  fecha: string | null;
}

// ---------- Gastos, balance y pagos (RF-09, RF-10) ----------

export type CategoriaGasto = 'Transporte' | 'Hospedaje' | 'Comida' | 'Actividades' | 'Otros';

export interface ParticipanteGasto {
  usuarioId: number;
  nombre: string;
  montoAsignado: number;
}

export interface Gasto {
  id: number;
  viajeId: number;
  concepto: string;
  monto: number;
  categoria: CategoriaGasto;
  /** ISO 8601 (UTC) */
  fecha: string;
  pagadoPorId: number;
  pagadoPorNombre: string;
  participantes: ParticipanteGasto[];
}

export interface GastoPeticion {
  concepto: string;
  monto: number;
  categoria: CategoriaGasto;
  pagadoPorId: number;
  participantesIds: number[];
  fecha?: string | null;
}

export interface Saldo {
  usuarioId: number;
  nombre: string;
  avatarAnimal: string | null;
  fotoUrl: string | null;
  /** false si ya salió del viaje pero aún tiene saldo pendiente. */
  esIntegrante: boolean;
  pagado: number;
  corresponde: number;
  /** Positivo: le deben. Negativo: debe. */
  saldo: number;
}

export interface Transferencia {
  deUsuarioId: number;
  deNombre: string;
  aUsuarioId: number;
  aNombre: string;
  monto: number;
}

export interface Pago extends Transferencia {
  id: number;
  fecha: string;
}

export interface Balance {
  totalGastado: number;
  promedioPorPersona: number;
  totalGastos: number;
  saldos: Saldo[];
  transferencias: Transferencia[];
  pagos: Pago[];
}

export interface PagoPeticion {
  deUsuarioId: number;
  aUsuarioId: number;
  monto: number;
}

// ---------- Catálogo (RF-14) y votaciones (RF-12) ----------

export interface PlantillaResumen {
  id: number;
  titulo: string;
  destino: string;
  duracionDias: number;
  personasMin: number;
  personasMax: number;
  costoEstimadoPorPersona: number;
  imagenUrl: string | null;
  totalActividades: number;
  clima: ClimaViaje | null;
  categoria: CategoriaDestino | null;
}

export type ClimaViaje = 'Calor' | 'Templado' | 'Frio';
export type CategoriaDestino = 'Playa' | 'Ciudad' | 'Montana' | 'PuebloMagico' | 'Desierto';

export interface ActividadPlantilla {
  id: number;
  dia: number;
  /** 'HH:mm:ss' o null */
  hora: string | null;
  titulo: string;
  costoEstimado: number | null;
}

export interface PlantillaDetalle extends Omit<PlantillaResumen, 'totalActividades'> {
  descripcion: string | null;
  activa: boolean;
  actividades: ActividadPlantilla[];
}

export interface FiltrosCatalogo {
  personas?: number;
  diasMin?: number;
  diasMax?: number;
}

export interface UsarPlantillaPeticion {
  nombre: string | null;
  tipo: TipoViaje;
  fechaInicio: string;
  numeroPersonas?: number;
}

export interface OpcionVotacion {
  id: number;
  texto: string;
  votos: number;
}

export interface Votacion {
  id: number;
  viajeId: number;
  pregunta: string;
  abierta: boolean;
  fechaCierre: string | null;
  creadaPorId: number;
  creadaPorNombre: string;
  totalVotos: number;
  totalIntegrantes: number;
  /** Opción que elegí (null si aún no voto). */
  miVotoOpcionId: number | null;
  opciones: OpcionVotacion[];
}

export interface CrearVotacionPeticion {
  pregunta: string;
  opciones: string[];
}

// ---------- Vaca (RF-11), pase de lista (RF-13) y administración (RF-15) ----------

export type EstadoAportacion = 'Pendiente' | 'Confirmada';

export interface Aportacion {
  id: number;
  usuarioId: number;
  usuarioNombre: string;
  avatarAnimal: string | null;
  monto: number;
  estado: EstadoAportacion;
  fecha: string;
  /** Ruta protegida: /api/aportaciones/{id}/comprobante (requiere el JWT). */
  comprobanteUrl: string | null;
}

export interface VacaDetalle extends Vaca {
  totalConfirmado: number;
  totalPendiente: number;
  /** El presupuesto por persona del viaje (null si no tiene). */
  metaPorPersona: number | null;
  aportaciones: Aportacion[];
}

export interface PersonaPase {
  usuarioId: number;
  nombre: string;
  avatarAnimal: string | null;
  fotoUrl: string | null;
  /** Hora en que confirmó (null si está pendiente). */
  fechaHora: string | null;
}

export interface PaseLista {
  id: number;
  mensaje: string;
  creadoPorId: number;
  creadoPorNombre: string;
  fechaHora: string;
  expiraEn: string;
  yoConfirme: boolean;
  confirmados: PersonaPase[];
  pendientes: PersonaPase[];
}

export interface UsuarioAdmin {
  id: number;
  nombre: string;
  correo: string;
  rol: RolGlobal;
  proveedorAuth: ProveedorAuth;
  activo: boolean;
  fechaRegistro: string;
}

export interface PlantillaPeticion {
  titulo: string;
  destino: string;
  duracionDias: number;
  personasMin: number;
  personasMax: number;
  costoEstimadoPorPersona: number;
  descripcion: string | null;
  imagenUrl: string | null;
  activa: boolean;
  actividades: { dia: number; hora: string | null; titulo: string; costoEstimado: number | null }[];
}

/** Artículo de la lista de equipaje compartida (RF-22). */
export interface ArticuloEquipaje {
  id: number;
  viajeId: number;
  nombre: string;
  /** Quién lo lleva; null = sin asignar (siempre en un viaje individual). */
  asignadoAId: number | null;
  asignadoANombre: string | null;
  empacado: boolean;
  creadoPorId: number;
  creadoPorNombre: string;
}

export interface ArticuloEquipajePeticion {
  nombre: string;
  asignadoAId: number | null;
  empacado: boolean;
}

/** Tipos de cambio (RF-21): cuánto vale 1 MXN en cada moneda (MXN = 1). */
export interface TiposCambio {
  base: 'MXN';
  /** Día del tipo de cambio (yyyy-MM-dd). */
  fecha: string;
  /** Cuándo lo descargó el servidor (UTC). */
  actualizadoEn: string;
  /** true si no se pudo consultar el del día y es el último guardado. */
  desactualizado: boolean;
  tasas: Record<string, number>;
}

/** Lugar encontrado por nombre (RF-18, Nominatim de OpenStreetMap). */
export interface Lugar {
  nombre: string;
  direccion: string;
  latitud: number;
  longitud: number;
}

// ---------- Itinerario con IA (RF-23) ----------

export type InteresViaje = 'Comida' | 'Playa' | 'Cultura' | 'Aventura' | 'VidaNocturna' | 'Descanso';
export type RitmoViaje = 'Tranquilo' | 'Normal' | 'Intenso';

export interface ItinerarioIAPeticion {
  intereses: InteresViaje[];
  ritmo: RitmoViaje;
  comentario: string | null;
  /** Primer día a planear ('yyyy-MM-dd'); se proponen como máximo 7 días. */
  desde: string | null;
}

/** Mismos campos que ActividadPeticion: se manda tal cual si el usuario la elige. */
export type ActividadPropuesta = ActividadPeticion;

export interface DiaPropuesto {
  fecha: string;
  actividades: ActividadPropuesta[];
}

export interface PropuestaItinerario {
  resumen: string;
  desde: string;
  hasta: string;
  dias: DiaPropuesto[];
  usosRestantes: number;
}

/** Usos de la IA que quedan hoy. disponible = false si el servidor no tiene la clave. */
export interface UsosIA {
  disponible: boolean;
  limiteDiario: number;
  restantesItinerario: number;
  restantesAsistente: number;
}

// ---------- Asistente del viaje (RF-24) ----------

export interface RespuestaAsistente {
  pregunta: string;
  respuesta: string;
  usosRestantes: number;
}
