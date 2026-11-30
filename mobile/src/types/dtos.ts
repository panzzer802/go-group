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
}

export interface AuthRespuesta {
  token: string;
  expiraEn: string; // ISO 8601 (UTC)
  usuario: Usuario;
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
}

/** Al editar no se cambia el tipo (un viaje grupal con integrantes no puede volverse individual). */
export type EditarViajePeticion = Omit<ViajePeticion, 'tipo'>;
