import { zodResolver } from '@hookform/resolvers/zod';
import { format, parseISO } from 'date-fns';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, FlatList, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import { AvisoError, Avatar, BotonAnimado, CampoTexto, Encabezado, EstadoVacio, Fondo, Skeleton, Texto } from '../../components/ui';
import { Hand, Megaphone, UserCheck, WifiOff } from '../../components/ui/iconos';
import { haptica } from '../../hooks/haptica';
import { useConfirmarPase, useLanzarPase, usePaseActivo } from '../../hooks/useGrupo';
import { useViaje } from '../../hooks/useViajes';
import type { PantallaViaje } from '../../navigation/tipos';
import { paseSchema, type PaseForm } from '../../schemas/grupoSchemas';
import { useAuthStore } from '../../store/authStore';
import { colores, TRAZO_ICONO } from '../../theme';
import type { PaseLista, PersonaPase } from '../../types/dtos';
import { fallaDePantalla } from '../../utils/errores';

type Fila = { tipo: 'titulo'; texto: string } | { tipo: 'persona'; p: PersonaPase; presente: boolean };

const hora = (iso: string) => format(parseISO(iso), 'HH:mm');

/** Formulario del organizador para lanzar un pase (mensaje opcional). */
function LanzarPase({ viajeId, hayActivo }: { viajeId: number; hayActivo: boolean }) {
  const lanzar = useLanzarPase(viajeId);
  const [errorApi, setErrorApi] = useState<string | null>(null);
  const { control, handleSubmit, reset, formState: { errors } } = useForm<PaseForm>({ resolver: zodResolver(paseSchema), defaultValues: { mensaje: '' } });

  const enviar = handleSubmit((d) => {
    const ejecutar = () =>
      lanzar.mutate(d.mensaje.trim() || null, {
        onSuccess: () => {
          haptica.exito();
          reset({ mensaje: '' });
        },
        onError: (e) => {
          haptica.error();
          setErrorApi(e.message);
        },
      });
    if (!hayActivo) return ejecutar();
    Alert.alert('Lanzar uno nuevo', 'El pase actual se cerrará y todos tendrán que confirmar otra vez.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Lanzar', onPress: ejecutar },
    ]);
  });

  return (
    <View className="mt-6 gap-3 rounded-xl border border-borde bg-superficie p-4">
      <Texto variante="subtitulo">{hayActivo ? 'Lanzar uno nuevo' : 'Lanzar pase de lista'}</Texto>
      <Controller
        control={control}
        name="mensaje"
        render={({ field }) => (
          <CampoTexto etiqueta="Mensaje (opcional)" placeholder="¿Ya están todos?" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.mensaje?.message} maxLength={120} />
        )}
      />
      <AvisoError mensaje={errorApi} />
      <BotonAnimado titulo="Lanzar" icono={Megaphone} variante={hayActivo ? 'secundario' : 'principal'} onPress={enviar} cargando={lanzar.isPending} />
    </View>
  );
}

/** Encabezado del pase vigente: mensaje, progreso y el botón "Estoy aquí". */
function EncabezadoPase({ pase, viajeId }: { pase: PaseLista; viajeId: number }) {
  const confirmar = useConfirmarPase(viajeId);
  const total = pase.confirmados.length + pase.pendientes.length;
  return (
    <View className="gap-4 pb-2">
      <View className="gap-2 rounded-xl border border-borde bg-superficie p-4">
        <Texto variante="etiqueta">
          {pase.creadoPorNombre.split(' ')[0]} · {hora(pase.fechaHora)}
        </Texto>
        <Texto variante="titulo">{pase.mensaje}</Texto>
        <Texto variante="secundario" accessibilityLiveRegion="polite">
          {pase.confirmados.length} de {total} ya están · se cierra a las {hora(pase.expiraEn)}
        </Texto>
      </View>
      {pase.yoConfirme ? (
        <View className="flex-row items-center gap-2">
          <UserCheck size={18} color={colores.exito} strokeWidth={TRAZO_ICONO} />
          <Texto className="text-exito">Ya confirmaste que estás aquí.</Texto>
        </View>
      ) : (
        <BotonAnimado
          titulo="Estoy aquí"
          icono={Hand}
          cargando={confirmar.isPending}
          onPress={() =>
            confirmar.mutate(pase.id, {
              onSuccess: () => haptica.exito(),
              onError: (e) => {
                haptica.error();
                Alert.alert('No se pudo confirmar', e.message);
              },
            })
          }
        />
      )}
    </View>
  );
}

/**
 * Pase de lista (RF-13). Sin notificaciones push: mientras la pantalla está abierta se consulta
 * cada 5 segundos, así el organizador ve llegar las confirmaciones.
 */
export function PaseListaScreen({ navigation, route }: PantallaViaje<'PaseLista'>) {
  const { viajeId } = route.params;
  const usuario = useAuthStore((s) => s.usuario);
  const viaje = useViaje(viajeId);
  const pase = usePaseActivo(viajeId);
  const soyOrganizador = viaje.data?.miRol === 'Organizador';

  const filas: Fila[] = pase.data
    ? [
        { tipo: 'titulo', texto: `Aquí · ${pase.data.confirmados.length}` },
        ...pase.data.confirmados.map((p): Fila => ({ tipo: 'persona', p, presente: true })),
        ...(pase.data.pendientes.length ? [{ tipo: 'titulo', texto: `Faltan · ${pase.data.pendientes.length}` } as Fila] : []),
        ...pase.data.pendientes.map((p): Fila => ({ tipo: 'persona', p, presente: false })),
      ]
    : [];

  let cuerpo;
  if (pase.isPending) {
    cuerpo = (
      <View className="gap-4 px-5 pt-2" accessibilityLabel="Cargando el pase de lista">
        <Skeleton alto={110} redondeo={12} />
        <Skeleton alto={48} />
        <Skeleton alto={48} />
      </View>
    );
  } else if (fallaDePantalla(pase)) {
    cuerpo = (
      <View className="flex-1 justify-center px-5">
        <EstadoVacio icono={WifiOff} titulo="No se pudo cargar el pase de lista" descripcion={pase.error.message} accion={{ titulo: 'Reintentar', onPress: () => pase.refetch() }} />
      </View>
    );
  } else {
    cuerpo = (
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <FlatList
          data={filas}
          keyExtractor={(f, i) => (f.tipo === 'titulo' ? `t${i}` : `p${f.p.usuarioId}`)}
          renderItem={({ item }) =>
            item.tipo === 'titulo' ? (
              <Texto variante="etiqueta" className="pb-1 pt-4">
                {item.texto}
              </Texto>
            ) : (
              <View className="flex-row items-center gap-3 py-2.5">
                <Avatar
                  animal={item.p.avatarAnimal}
                  fotoUrl={item.p.fotoUrl}
                  accesorios={viaje.data?.miembros.find((m) => m.usuarioId === item.p.usuarioId)?.avatarAccesorios}
                  tamano={36}
                />
                <Texto className={`flex-1 ${item.presente ? '' : 'text-texto-2'}`} numberOfLines={1}>
                  {item.p.usuarioId === usuario?.id ? 'Tú' : item.p.nombre}
                </Texto>
                <Texto variante="secundario" className={item.presente ? 'text-exito' : 'text-texto-3'}>
                  {item.presente && item.p.fechaHora ? hora(item.p.fechaHora) : 'Pendiente'}
                </Texto>
              </View>
            )
          }
          ListHeaderComponent={pase.data ? <EncabezadoPase pase={pase.data} viajeId={viajeId} /> : undefined}
          ListEmptyComponent={
            <EstadoVacio
              icono={Megaphone}
              titulo="No hay un pase de lista activo"
              descripcion={soyOrganizador ? 'Lánzalo para saber si ya están todos.' : 'Cuando el organizador lo lance, aquí podrás confirmar que estás.'}
            />
          }
          ListFooterComponent={soyOrganizador ? <LanzarPase viajeId={viajeId} hayActivo={!!pase.data} /> : undefined}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 48 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      </KeyboardAvoidingView>
    );
  }

  return (
    <Fondo>
      <Encabezado titulo="Pase de lista" onAtras={() => navigation.goBack()} />
      {cuerpo}
    </Fondo>
  );
}
