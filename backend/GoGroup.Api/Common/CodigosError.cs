namespace GoGroup.Api.Common;

/// <summary>Códigos de error que recibe la app en error.code (catálogo único para no repetir cadenas).</summary>
public static class CodigosError
{
    // Generales
    public const string Validacion = "VALIDACION";
    public const string NoAutenticado = "NO_AUTENTICADO";
    public const string SinPermiso = "SIN_PERMISO";
    public const string ErrorInterno = "ERROR_INTERNO";
    public const string DemasiadosIntentos = "DEMASIADOS_INTENTOS";
    public const string SoloLectura = "SOLO_LECTURA";
    public const string DemoNoDisponible = "DEMO_NO_DISPONIBLE";

    // Autenticación y usuarios
    public const string CorreoDuplicado = "CORREO_DUPLICADO";
    public const string PasswordDebil = "PASSWORD_DEBIL";
    public const string CredencialesInvalidas = "CREDENCIALES_INVALIDAS";
    public const string CuentaDesactivada = "CUENTA_DESACTIVADA";
    public const string GoogleTokenInvalido = "GOOGLE_TOKEN_INVALIDO";
    public const string GoogleNoConfigurado = "GOOGLE_NO_CONFIGURADO";
    public const string UsuarioNoEncontrado = "USUARIO_NO_ENCONTRADO";
    public const string AvatarInvalido = "AVATAR_INVALIDO";
    public const string AccesorioInvalido = "ACCESORIO_INVALIDO";

    // Viajes
    public const string ViajeNoEncontrado = "VIAJE_NO_ENCONTRADO";
    public const string FechasInvalidas = "FECHAS_INVALIDAS";
    public const string ItinerarioFueraDeFechas = "ITINERARIO_FUERA_DE_FECHAS";
    public const string PresupuestoInvalido = "PRESUPUESTO_INVALIDO";
    public const string NoEsMiembro = "NO_ES_MIEMBRO";
    public const string SoloOrganizador = "SOLO_ORGANIZADOR";
    public const string CodigoInvalido = "CODIGO_INVALIDO";
    public const string ViajeLleno = "VIAJE_LLENO";
    public const string YaEsMiembro = "YA_ES_MIEMBRO";
    public const string MiembroNoEncontrado = "MIEMBRO_NO_ENCONTRADO";
    public const string OrganizadorNoPuedeSalir = "ORGANIZADOR_NO_PUEDE_SALIR";

    // Itinerario y notas
    public const string ActividadNoEncontrada = "ACTIVIDAD_NO_ENCONTRADA";
    public const string NotaNoEncontrada = "NOTA_NO_ENCONTRADA";
    public const string FechaFueraDelViaje = "FECHA_FUERA_DEL_VIAJE";
    public const string SoloCreadorUOrganizador = "SOLO_CREADOR_U_ORGANIZADOR";

    // Gastos, balance y liquidaciones
    public const string GastoNoEncontrado = "GASTO_NO_ENCONTRADO";
    public const string ParticipanteNoEsMiembro = "PARTICIPANTE_NO_ES_MIEMBRO";
    public const string SinParticipantes = "SIN_PARTICIPANTES";
    public const string SoloPagadorUOrganizador = "SOLO_PAGADOR_U_ORGANIZADOR";
    public const string PagoInvalido = "PAGO_INVALIDO";
    public const string MontoExcedeDeuda = "MONTO_EXCEDE_DEUDA";
    public const string PagoEnProceso = "PAGO_EN_PROCESO";

    // Modo individual (RF-17)
    public const string SoloViajeGrupal = "SOLO_VIAJE_GRUPAL";

    // Catálogo (RF-14)
    public const string PlantillaNoEncontrada = "PLANTILLA_NO_ENCONTRADA";

    // Votaciones (RF-12)
    public const string VotacionNoEncontrada = "VOTACION_NO_ENCONTRADA";
    public const string VotacionCerrada = "VOTACION_CERRADA";
    public const string YaVoto = "YA_VOTO";
    public const string OpcionInvalida = "OPCION_INVALIDA";

    // Vaca (RF-11)
    public const string AportacionNoEncontrada = "APORTACION_NO_ENCONTRADA";
    public const string AportacionYaConfirmada = "APORTACION_YA_CONFIRMADA";
    public const string ComprobanteInvalido = "COMPROBANTE_INVALIDO";
    public const string FotoInvalida = "FOTO_INVALIDA";
    public const string MontoInvalido = "MONTO_INVALIDO";
    public const string SoloQuienAporto = "SOLO_QUIEN_APORTO";

    // Pase de lista (RF-13)
    public const string PaseNoEncontrado = "PASE_NO_ENCONTRADO";
    public const string PaseExpirado = "PASE_EXPIRADO";
    public const string YaConfirmo = "YA_CONFIRMO";

    // Administración (RF-15)
    public const string NoPuedeDesactivarse = "NO_PUEDE_DESACTIVARSE";
    public const string PlantillaInvalida = "PLANTILLA_INVALIDA";

    // Lista de equipaje (RF-22)
    public const string ArticuloNoEncontrado = "ARTICULO_NO_ENCONTRADO";
    public const string AsignadoNoEsMiembro = "ASIGNADO_NO_ES_MIEMBRO";
    public const string EquipajeLleno = "EQUIPAJE_LLENO";

    // Convertidor de monedas (RF-21)
    public const string TiposCambioNoDisponibles = "TIPOS_CAMBIO_NO_DISPONIBLES";

    // Mapa del itinerario (RF-18)
    public const string UbicacionIncompleta = "UBICACION_INCOMPLETA";
    public const string LugaresNoDisponibles = "LUGARES_NO_DISPONIBLES";

    // Funciones con IA (RF-23 y RF-24)
    public const string LimiteIAAlcanzado = "LIMITE_IA_ALCANZADO";
    public const string IANoConfigurada = "IA_NO_CONFIGURADA";
    public const string IANoDisponible = "IA_NO_DISPONIBLE";
    public const string IARespuestaInvalida = "IA_RESPUESTA_INVALIDA";

    // Notificaciones push (RF-19)
    public const string TokenPushInvalido = "TOKEN_PUSH_INVALIDO";
}
