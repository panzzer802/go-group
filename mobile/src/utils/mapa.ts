import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import type { Actividad } from '../types/dtos';

/**
 * En Android, el mapa nativo necesita la clave de Google Maps de la compilación (variable de EAS
 * GOOGLE_MAPS_API_KEY); sin ella se cerraría la app al abrirlo. En Expo Go y en iOS siempre funciona.
 */
export const MAPAS_DISPONIBLES =
  Platform.OS !== 'android' ||
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
  Constants.expoConfig?.extra?.mapasDisponibles === true;

export interface Punto {
  latitude: number;
  longitude: number;
}

/** Actividad que sí tiene ubicación (RF-18). */
export type ActividadUbicada = Actividad & { latitud: number; longitud: number };

export function tieneUbicacion(a: Actividad): a is ActividadUbicada {
  return a.latitud != null && a.longitud != null;
}

/** Orden del recorrido: por hora; las que no tienen hora van al final, en el orden en que se crearon. */
export function ordenarPorHora<T extends Actividad>(lista: T[]): T[] {
  return [...lista].sort((a, b) => {
    if (a.horaInicio === b.horaInicio) return a.id - b.id;
    if (a.horaInicio === null) return 1;
    if (b.horaInicio === null) return -1;
    return a.horaInicio.localeCompare(b.horaInicio);
  });
}

export const puntoDe = (a: ActividadUbicada): Punto => ({ latitude: a.latitud, longitude: a.longitud });

/** Vista general de México cuando todavía no hay nada que mostrar. */
export const REGION_MEXICO = { latitude: 23.6, longitude: -102.5, latitudeDelta: 22, longitudeDelta: 22 };

/** Acercamiento para un solo punto (unas cuadras alrededor). */
export const regionDe = (p: Punto, delta = 0.02) => ({ ...p, latitudeDelta: delta, longitudeDelta: delta });

/**
 * Estilo oscuro para Google Maps (Android), para que el mapa no deslumbre junto al resto de la app.
 * En iOS se usa `userInterfaceStyle="dark"` de Apple Maps.
 */
export const ESTILO_MAPA_OSCURO = [
  { elementType: 'geometry', stylers: [{ color: '#1d1d22' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#a1a1aa' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#141417' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#3f3f46' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#23232a' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#1a2a22' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2e2e35' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#8a8a94' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3a3a42' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#26262b' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e1a2b' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#5c6b80' }] },
];
