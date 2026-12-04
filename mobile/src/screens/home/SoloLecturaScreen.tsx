import { useNavigation } from '@react-navigation/native';
import { View } from 'react-native';

import { Encabezado, EstadoVacio, Fondo, useCrearCuenta } from '../../components/ui';
import { Eye } from '../../components/ui/iconos';

/** Reemplaza a los formularios en la demo de invitado, para no llenar algo que no se podrá guardar. */
export function SoloLecturaScreen() {
  const navigation = useNavigation();
  const crearCuenta = useCrearCuenta();
  return (
    <Fondo>
      <Encabezado titulo="" tipoAtras="cerrar" onAtras={() => navigation.goBack()} />
      <View className="flex-1 justify-center px-5 pb-20">
        <EstadoVacio
          icono={Eye}
          titulo="La demo es de solo lectura"
          descripcion="Crea tu cuenta para armar tus propios viajes. Es gratis y toma menos de un minuto."
          accion={{ titulo: 'Crear mi cuenta', onPress: crearCuenta }}
        />
      </View>
    </Fondo>
  );
}
