import * as Haptics from 'expo-haptics';

/** Atajos de expo-haptics. Se ignoran los errores (p. ej. dispositivos sin motor de vibración). */
export const haptica = {
  ligera: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  media: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}),
  seleccion: () => Haptics.selectionAsync().catch(() => {}),
  exito: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  error: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {}),
  aviso: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}),
};
