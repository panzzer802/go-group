import { useMutation } from '@tanstack/react-query';

import { authService } from '../services/authService';
import { usuariosService } from '../services/usuariosService';
import { viajesService } from '../services/viajesService';
import { useAppStore } from '../store/appStore';
import { useAuthStore } from '../store/authStore';
import type { ActualizarPerfilPeticion, LoginPeticion, RegistroPeticion } from '../types/dtos';

export function useLogin() {
  const iniciarSesion = useAuthStore((s) => s.iniciarSesion);
  return useMutation({
    mutationFn: (datos: LoginPeticion) => authService.login(datos),
    onSuccess: iniciarSesion,
  });
}

export function useRegistro() {
  const iniciarSesion = useAuthStore((s) => s.iniciarSesion);
  return useMutation({
    mutationFn: (datos: RegistroPeticion) => authService.registro(datos),
    onSuccess: iniciarSesion,
  });
}

/** "Probar la demo": entra como invitado y abre directo el viaje de ejemplo. */
export function useProbarDemo() {
  const iniciarSesion = useAuthStore((s) => s.iniciarSesion);
  const irA = useAppStore((s) => s.irA);
  return useMutation({
    mutationFn: authService.invitado,
    onSuccess: async (auth) => {
      await iniciarSesion(auth);
      const viajes = await viajesService.listar().catch(() => []);
      const ejemplo = viajes.find((v) => v.tipo === 'Grupal');
      if (ejemplo) irA({ tipo: 'viaje', id: ejemplo.id });
    },
  });
}

export function useLoginGoogle() {
  const iniciarSesion = useAuthStore((s) => s.iniciarSesion);
  return useMutation({
    mutationFn: (idToken: string) => authService.google(idToken),
    onSuccess: iniciarSesion,
  });
}

/** RF-03: subir o quitar la foto de perfil. */
export function useFotoPerfil() {
  const actualizarUsuario = useAuthStore((s) => s.actualizarUsuario);
  const subir = useMutation({ mutationFn: usuariosService.subirFoto, onSuccess: actualizarUsuario });
  const quitar = useMutation({ mutationFn: usuariosService.quitarFoto, onSuccess: actualizarUsuario });
  return { subir, quitar };
}

export function useActualizarPerfil() {
  const actualizarUsuario = useAuthStore((s) => s.actualizarUsuario);
  return useMutation({
    mutationFn: (datos: ActualizarPerfilPeticion) => usuariosService.actualizarMiPerfil(datos),
    onSuccess: actualizarUsuario,
  });
}
