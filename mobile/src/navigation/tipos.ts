import type { RolEnViaje } from '../types/dtos';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

/** Pantallas dentro de un viaje (TripStack). */
export type TripStackParamList = {
  DetalleViaje: { id: number };
  /** Notas de una actividad (actividadId) o de un día del viaje (fecha 'yyyy-MM-dd'). */
  Notas: { viajeId: number; actividadId?: number; fecha?: string; titulo: string; miRol: RolEnViaje; grupal: boolean };
  Gastos: { viajeId: number };
  /** Sin gastoId: gasto nuevo. Con gastoId: editar. */
  FormularioGasto: { viajeId: number; gastoId?: number };
  Balance: { viajeId: number };
  Votaciones: { viajeId: number };
  FormularioVotacion: { viajeId: number };
  Vaca: { viajeId: number };
  FormularioAportacion: { viajeId: number };
  /** Imagen del comprobante de una aportación (ruta protegida). */
  Comprobante: { ruta: string; titulo: string };
  PaseLista: { viajeId: number };
  Equipaje: { viajeId: number };
  /** Hoja para editar, asignar o eliminar un artículo. */
  ArticuloEquipaje: { viajeId: number; articuloId: number };
  /** Elegir la ubicación de una actividad (RF-18). Regresa el resultado por appStore. */
  SelectorUbicacion: { viajeId: number; latitud?: number; longitud?: number; lugar?: string };
  /** Proponer actividades con IA (RF-23); dia = día abierto en el itinerario ('yyyy-MM-dd'). */
  ItinerarioIA: { viajeId: number; dia?: string };
  /** Preguntas y respuestas sobre el viaje con IA (RF-24). */
  Asistente: { viajeId: number };
  /** Hoja con el código de invitación y su QR. */
  Compartir: { viajeId: number };
};

/** Pestañas principales (MainTabs). */
export type MainTabsParamList = {
  Inicio: undefined;
  Explorar: undefined;
  Perfil: undefined;
};

/** Pila raíz: el grupo de autenticación o el de la app, según exista sesión. */
export type RootStackParamList = {
  // AuthStack
  Splash: undefined;
  Login: undefined;
  Registro: undefined;
  /** Dirección de la API (se puede abrir con o sin sesión). */
  Servidor: undefined;
  // App
  Main: NavigatorScreenParams<MainTabsParamList>;
  Viaje: NavigatorScreenParams<TripStackParamList>;
  FormularioViaje: { id?: number } | undefined;
  /** Detalle de una plantilla del catálogo (RF-14). */
  DetallePlantilla: { id: number };
  /** Ruleta (RF-16); puede abrirse con opciones ya cargadas (p. ej. un empate en una votación). */
  Ruleta: { opciones?: string[] } | undefined;
  /** Convertidor de monedas (RF-21). Desde un gasto ofrece usar el resultado en pesos. */
  Convertidor: { monto?: string; desdeGasto?: boolean } | undefined;
  /** Panel de administración (RF-15, solo rol Admin). */
  Admin: undefined;
  FormularioPlantilla: { id?: number } | undefined;
  /** Con código: viene de escanear el QR de una invitación. */
  Unirse: { codigo?: string } | undefined;
};

export type PantallaRaiz<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;

export type PantallaTab<T extends keyof MainTabsParamList> = CompositeScreenProps<
  BottomTabScreenProps<MainTabsParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;

export type PantallaViaje<T extends keyof TripStackParamList> = CompositeScreenProps<
  NativeStackScreenProps<TripStackParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
