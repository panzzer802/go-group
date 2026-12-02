import { useMutation } from '@tanstack/react-query';

import { authService } from '../services/authService';
import { usuariosService } from '../services/usuariosService';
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

export function useLoginGoogle() {
  const iniciarSesion = useAuthStore((s) => s.iniciarSesion);
  return useMutation({
    mutationFn: (idToken: string) => authService.google(idToken),
    onSuccess: iniciarSesion,
  });
}

export function useActualizarPerfil() {
  const actualizarUsuario = useAuthStore((s) => s.actualizarUsuario);
  return useMutation({
    mutationFn: (datos: ActualizarPerfilPeticion) => usuariosService.actualizarMiPerfil(datos),
    onSuccess: actualizarUsuario,
  });
}
