import { View } from 'react-native';

import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { BotonAnimado } from './BotonAnimado';
import { Texto } from './Texto';

/** Cierra la demo y abre el registro. */
export function useCrearCuenta() {
  const cerrarSesion = useAuthStore((s) => s.cerrarSesion);
  const irA = useAppStore((s) => s.irA);
  return async () => {
    irA({ tipo: 'registro' });
    await cerrarSesion();
  };
}

/** Tarjeta "Estás viendo la demo". No se dibuja en una sesión normal. */
export function AvisoDemo() {
  const soloLectura = useAuthStore((s) => s.soloLectura);
  const crearCuenta = useCrearCuenta();
  if (!soloLectura) return null;
  return (
    <View className="gap-3 rounded-xl border border-acento/40 bg-acento/10 p-4">
      <View>
        <Texto variante="subtitulo">Estás viendo la demo</Texto>
        <Texto variante="secundario" className="mt-1">
          Explora el viaje de ejemplo con libertad: no se puede cambiar nada.
        </Texto>
      </View>
      <BotonAnimado titulo="Crear mi cuenta" compacto onPress={crearCuenta} />
    </View>
  );
}
