import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, ScrollView, View } from 'react-native';

import { Avatar, BotonAnimado, CampoTexto, HojaInferior, Presionable, Texto } from '../../components/ui';
import { Trash2 } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useEditarArticulo, useEliminarArticulo, useEquipaje } from '../../hooks/useEquipaje';
import { useViaje } from '../../hooks/useViajes';
import type { PantallaViaje } from '../../navigation/tipos';
import { articuloSchema, type ArticuloForm } from '../../schemas/equipajeSchemas';
import { useAuthStore } from '../../store/authStore';
import type { ArticuloEquipaje, Miembro } from '../../types/dtos';

/** Chip para elegir quién lleva el artículo. */
function Opcion({ elegido, etiqueta, onPress, children }: { elegido: boolean; etiqueta: string; onPress: () => void; children?: React.ReactNode }) {
  return (
    <Presionable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: elegido }}
      accessibilityLabel={etiqueta}
      className={`flex-row items-center gap-2 rounded-full border px-3 py-1.5 ${elegido ? 'border-acento bg-acento/10' : 'border-borde'}`}
    >
      {children}
      <Texto className={elegido ? 'text-acento' : ''}>{etiqueta}</Texto>
    </Presionable>
  );
}

function Formulario({ a, miembros, grupal, cerrar, viajeId }: { a: ArticuloEquipaje; miembros: Miembro[]; grupal: boolean; cerrar: () => void; viajeId: number }) {
  const usuario = useAuthStore((s) => s.usuario);
  const invitado = useAuthStore((s) => s.soloLectura);
  const viaje = useViaje(viajeId);
  const editar = useEditarArticulo(viajeId);
  const eliminar = useEliminarArticulo(viajeId);
  const [errorApi, setErrorApi] = useState<string | null>(null);
  const { control, handleSubmit, formState: { errors, submitCount } } = useForm<ArticuloForm>({
    resolver: zodResolver(articuloSchema),
    defaultValues: { nombre: a.nombre, asignadoAId: a.asignadoAId },
  });
  const puedeBorrar = !invitado && (a.creadoPorId === usuario?.id || viaje.data?.miRol === 'Organizador');

  const guardar = handleSubmit((d) => {
    setErrorApi(null);
    editar.mutate(
      { id: a.id, datos: { nombre: d.nombre, asignadoAId: d.asignadoAId, empacado: a.empacado } },
      {
        onSuccess: () => {
          haptica.exito();
          cerrar();
        },
        onError: (e) => {
          haptica.error();
          setErrorApi(e.message);
        },
      },
    );
  });

  const borrar = () => {
    haptica.aviso();
    Alert.alert('Eliminar artículo', `"${a.nombre}" se quitará de la lista de todos.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => eliminar.mutate(a.id, { onSuccess: cerrar, onError: (e) => Alert.alert('No se pudo eliminar', e.message) }),
      },
    ]);
  };

  return (
    <ScrollView style={{ maxHeight: 520, flexGrow: 0, flexShrink: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Texto variante="titulo" className="mb-4">
        Editar artículo
      </Texto>
      <Controller
        control={control}
        name="nombre"
        render={({ field }) => (
          <CampoTexto etiqueta="Qué hay que llevar" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.nombre?.message} sacudir={submitCount} maxLength={80} />
        )}
      />

      {grupal ? (
        <View className="mt-5">
          <Texto variante="etiqueta" className="mb-2">
            Quién lo lleva
          </Texto>
          <Controller
            control={control}
            name="asignadoAId"
            render={({ field }) => (
              <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup">
                <Opcion elegido={field.value === null} etiqueta="Nadie aún" onPress={() => field.onChange(null)} />
                {miembros.map((m) => (
                  <Opcion key={m.usuarioId} elegido={field.value === m.usuarioId} etiqueta={m.usuarioId === usuario?.id ? 'Yo' : m.nombre.split(' ')[0]} onPress={() => field.onChange(m.usuarioId)}>
                    <Avatar animal={m.avatarAnimal} fotoUrl={m.fotoUrl} accesorios={m.avatarAccesorios} tamano={24} />
                  </Opcion>
                ))}
              </View>
            )}
          />
        </View>
      ) : null}

      {errorApi ? (
        <Texto variante="secundario" className="mt-4 text-peligro">
          {errorApi}
        </Texto>
      ) : null}
      <BotonAnimado titulo="Guardar" onPress={guardar} cargando={editar.isPending} className="mt-6" />
      {puedeBorrar ? <BotonAnimado titulo="Eliminar" icono={Trash2} variante="peligro" onPress={borrar} cargando={eliminar.isPending} className="mt-3" /> : null}
      <Texto variante="secundario" className="mt-4 text-center">
        Lo agregó {a.creadoPorId === usuario?.id ? 'tú' : a.creadoPorNombre.split(' ')[0]}
      </Texto>
    </ScrollView>
  );
}

/** Hoja para renombrar, asignar o eliminar un artículo de la lista de equipaje (RF-22). */
export function ArticuloEquipajeScreen({ navigation, route }: PantallaViaje<'ArticuloEquipaje'>) {
  const { viajeId, articuloId } = route.params;
  const viaje = useViaje(viajeId);
  const articulo = useEquipaje(viajeId).data?.find((a) => a.id === articuloId);
  return (
    <HojaInferior onCerrada={() => navigation.goBack()}>
      {(cerrar) =>
        articulo && viaje.data ? (
          <Formulario a={articulo} miembros={viaje.data.miembros} grupal={viaje.data.tipo === 'Grupal'} cerrar={cerrar} viajeId={viajeId} />
        ) : (
          <Texto variante="secundario">Este artículo ya no está en la lista.</Texto>
        )
      }
    </HojaInferior>
  );
}
