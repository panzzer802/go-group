using GoGroup.Api.Almacenamiento;
using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.Data;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories;
using GoGroup.Api.Services;
using GoGroup.Tests.Utilidades;

namespace GoGroup.Tests;

/// <summary>Almacenamiento en memoria: las pruebas no escriben en el disco.</summary>
public sealed class AlmacenamientoFalso : IAlmacenamientoArchivos
{
    public Dictionary<string, (byte[] Bytes, string Tipo)> Archivos { get; } = [];

    public async Task<ArchivoGuardado> GuardarAsync(Stream contenido, string carpeta, string extension, string contentType, CancellationToken ct = default)
    {
        using var m = new MemoryStream();
        await contenido.CopyToAsync(m, ct);
        var clave = $"{carpeta}/{Guid.NewGuid():N}{extension}";
        Archivos[clave] = (m.ToArray(), contentType);
        return new ArchivoGuardado(clave, contentType);
    }

    public Task<ArchivoLeido?> AbrirAsync(string clave, CancellationToken ct = default) =>
        Task.FromResult(Archivos.TryGetValue(clave, out var a) ? new ArchivoLeido(new MemoryStream(a.Bytes), a.Tipo) : null);

    public Task EliminarAsync(string clave, CancellationToken ct = default)
    {
        Archivos.Remove(clave);
        return Task.CompletedTask;
    }
}

/// <summary>Reloj que se puede adelantar a mano (para la vigencia del pase de lista).</summary>
public sealed class RelojFalso(DateTimeOffset inicio) : TimeProvider
{
    public DateTimeOffset Ahora { get; set; } = inicio;
    public override DateTimeOffset GetUtcNow() => Ahora;
}

/// <summary>Vaca (RF-11), pase de lista (RF-13) y administración (RF-15).</summary>
public class VacaPaseAdminTests
{
    private static readonly DateOnly Inicio = new(2026, 12, 12);
    private static readonly byte[] Jpg = [0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46];
    private static readonly byte[] Exe = [0x4D, 0x5A, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00];

    private static ArchivoSubido Archivo(byte[] bytes) => new(new MemoryStream(bytes), bytes.Length);

    private static async Task<(int ViajeId, int Org, int Part)> ViajeAsync(GoGroupDbContext db, TipoViaje tipo = TipoViaje.Grupal)
    {
        var viajes = Fabrica.CrearViajeService(db);
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var part = await Fabrica.CrearUsuarioAsync(db, "Jesus");
        var v = await viajes.CrearAsync(org.Id, new CrearViajeRequest("Mazatlán", "Mazatlán, Sinaloa", tipo, Inicio, Inicio.AddDays(2), 3000m));
        if (tipo == TipoViaje.Grupal) await viajes.UnirseAsync(part.Id, v.CodigoInvitacion!);
        return (v.Id, org.Id, part.Id);
    }

    // ---------- Vaca ----------

    private static AportacionService Vaca(GoGroupDbContext db, AlmacenamientoFalso? almacen = null) =>
        new(new ViajeRepository(db), new MiembroViajeRepository(db), new AportacionRepository(db), almacen ?? new AlmacenamientoFalso(), TimeProvider.System);

    [Fact]
    public async Task RegistrarAportacion_ComprobanteFaltanteNoImagenOMuyGrande_LanzaComprobanteInvalido400()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, _, part) = await ViajeAsync(db);
        var vaca = Vaca(db);

        var sin = await Assert.ThrowsAsync<ValidacionException>(() => vaca.RegistrarAsync(viajeId, part, 500m, null));
        var exe = await Assert.ThrowsAsync<ValidacionException>(() => vaca.RegistrarAsync(viajeId, part, 500m, Archivo(Exe)));
        var grande = await Assert.ThrowsAsync<ValidacionException>(() =>
            vaca.RegistrarAsync(viajeId, part, 500m, new ArchivoSubido(new MemoryStream(Jpg), AportacionService.TamanoMaximo + 1)));

        Assert.All([sin, exe, grande], ex => Assert.Equal(CodigosError.ComprobanteInvalido, ex.Codigo));
        Assert.Empty(db.Aportaciones);
    }

    [Fact]
    public async Task ConfirmarAportacion_SoloOrganizador_UnaVez_YCuentaEnElProgresoDeLaVaca()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, org, part) = await ViajeAsync(db);
        var almacen = new AlmacenamientoFalso();
        var vaca = Vaca(db, almacen);

        var a = await vaca.RegistrarAsync(viajeId, part, 1500.50m, Archivo(Jpg));
        Assert.Equal(EstadoAportacion.Pendiente, a.Estado);
        Assert.Single(almacen.Archivos);
        Assert.EndsWith($"/api/aportaciones/{a.Id}/comprobante", a.ComprobanteUrl);

        var ex = await Assert.ThrowsAsync<ProhibidoException>(() => vaca.ConfirmarAsync(a.Id, part));
        Assert.Equal(CodigosError.SoloOrganizador, ex.Codigo);

        await vaca.ConfirmarAsync(a.Id, org);
        var dos = await Assert.ThrowsAsync<ConflictoException>(() => vaca.ConfirmarAsync(a.Id, org));
        Assert.Equal(CodigosError.AportacionYaConfirmada, dos.Codigo);

        var resumen = await vaca.ObtenerVacaAsync(viajeId, org);
        Assert.Equal((1, 2), (resumen.Aportaron, resumen.Total));
        Assert.Equal(1500.50m, resumen.TotalConfirmado);
    }

    [Fact]
    public async Task Comprobante_NoIntegrante_LanzaProhibido_YIntegranteLoAbre()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, org, part) = await ViajeAsync(db);
        var vaca = Vaca(db);
        var a = await vaca.RegistrarAsync(viajeId, part, 200m, Archivo(Jpg));
        var extrano = await Fabrica.CrearUsuarioAsync(db, "Extrano");

        await Assert.ThrowsAsync<ProhibidoException>(() => vaca.AbrirComprobanteAsync(a.Id, extrano.Id));
        var archivo = await vaca.AbrirComprobanteAsync(a.Id, org);

        Assert.Equal("image/jpeg", archivo.ContentType);
    }

    [Fact]
    public async Task EliminarAportacion_SoloQuienLaRegistro_MientrasEstePendiente_YBorraElComprobante()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, org, part) = await ViajeAsync(db);
        var almacen = new AlmacenamientoFalso();
        var vaca = Vaca(db, almacen);
        var mia = await vaca.RegistrarAsync(viajeId, part, 800m, Archivo(Jpg));
        var confirmada = await vaca.RegistrarAsync(viajeId, part, 200m, Archivo(Jpg));
        await vaca.ConfirmarAsync(confirmada.Id, org);

        // El organizador no puede borrar la aportación de otro (403).
        var ajena = await Assert.ThrowsAsync<ProhibidoException>(() => vaca.EliminarAsync(mia.Id, org));
        Assert.Equal(CodigosError.SoloQuienAporto, ajena.Codigo);
        // Una aportación confirmada ya no se borra (409).
        var yaConfirmada = await Assert.ThrowsAsync<ConflictoException>(() => vaca.EliminarAsync(confirmada.Id, part));
        Assert.Equal(CodigosError.AportacionYaConfirmada, yaConfirmada.Codigo);

        await vaca.EliminarAsync(mia.Id, part);

        Assert.Equal([confirmada.Id], db.Aportaciones.Select(a => a.Id));
        Assert.Single(almacen.Archivos); // solo queda el comprobante de la confirmada
    }

    [Fact]
    public async Task EliminarViaje_BorraTambienLosArchivosDeLosComprobantes()
    {
        await using var db = Fabrica.CrearDb();
        var almacen = new AlmacenamientoFalso();
        var (viajeId, org, part) = await ViajeAsync(db);
        await Vaca(db, almacen).RegistrarAsync(viajeId, part, 300m, Archivo(Jpg));
        await Vaca(db, almacen).RegistrarAsync(viajeId, org, 300m, Archivo(Jpg));
        Assert.Equal(2, almacen.Archivos.Count);

        await Fabrica.CrearViajeService(db, almacen).EliminarAsync(viajeId, org);

        Assert.Empty(almacen.Archivos);
    }

    [Fact]
    public async Task Vaca_ViajeIndividual_LanzaSoloViajeGrupal()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, org, _) = await ViajeAsync(db, TipoViaje.Individual);

        var ex = await Assert.ThrowsAsync<ValidacionException>(() => Vaca(db).RegistrarAsync(viajeId, org, 100m, Archivo(Jpg)));

        Assert.Equal(CodigosError.SoloViajeGrupal, ex.Codigo);
    }

    // ---------- Pase de lista ----------

    private static PaseListaService Pases(GoGroupDbContext db, TimeProvider reloj) =>
        new(new ViajeRepository(db), new MiembroViajeRepository(db), new PaseListaRepository(db), reloj);

    [Fact]
    public async Task LanzarPase_SoloOrganizador_YQuedaConfirmadoQuienLoLanza()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, org, part) = await ViajeAsync(db);
        var pases = Pases(db, TimeProvider.System);

        var ex = await Assert.ThrowsAsync<ProhibidoException>(() => pases.LanzarAsync(viajeId, part, new LanzarPaseRequest(null)));
        Assert.Equal(CodigosError.SoloOrganizador, ex.Codigo);

        var pase = await pases.LanzarAsync(viajeId, org, new LanzarPaseRequest(null));
        Assert.Equal(PaseListaService.MensajePredeterminado, pase.Mensaje);
        Assert.Equal([org], pase.Confirmados.Select(c => c.UsuarioId));
        Assert.Equal([part], pase.Pendientes.Select(c => c.UsuarioId));
    }

    [Fact]
    public async Task ConfirmarPase_UnaVez_SoloElVigente_YExpiraALasDosHoras()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, org, part) = await ViajeAsync(db);
        var reloj = new RelojFalso(new DateTimeOffset(2026, 12, 12, 18, 0, 0, TimeSpan.Zero));
        var pases = Pases(db, reloj);

        var primero = await pases.LanzarAsync(viajeId, org, new LanzarPaseRequest("¿Ya están en el lobby?"));
        var confirmado = await pases.ConfirmarAsync(primero.Id, part);
        Assert.True(confirmado.YoConfirme);
        Assert.Empty(confirmado.Pendientes);
        var dos = await Assert.ThrowsAsync<ConflictoException>(() => pases.ConfirmarAsync(primero.Id, part));
        Assert.Equal(CodigosError.YaConfirmo, dos.Codigo);

        // Un pase nuevo reemplaza al anterior.
        reloj.Ahora = reloj.Ahora.AddMinutes(30);
        await pases.LanzarAsync(viajeId, org, new LanzarPaseRequest(null));
        var viejo = await Assert.ThrowsAsync<ConflictoException>(() => pases.ConfirmarAsync(primero.Id, part));
        Assert.Equal(CodigosError.PaseExpirado, viejo.Codigo);

        // Pasadas dos horas ya no hay pase activo.
        reloj.Ahora = reloj.Ahora.Add(PaseListaService.Vigencia);
        Assert.Null(await pases.ObtenerActivoAsync(viajeId, part));
    }

    // ---------- Administración ----------

    private static AdminService Admin(GoGroupDbContext db) => new(new AdminRepository(db));

    private static PlantillaRequest Plantilla(int dias, int min, int max, params (int Dia, string Titulo)[] actividades) =>
        new("Tequila y Guadalajara", "Guadalajara, Jalisco", dias, min, max, 2800m, null, null, true,
            actividades.Select(a => new ActividadPlantillaRequest(a.Dia, new TimeOnly(10, 0), a.Titulo, 100m)).ToList());

    [Fact]
    public async Task CambiarEstado_AdminNoPuedeDesactivarse_YDesactivaAOtro()
    {
        await using var db = Fabrica.CrearDb();
        var admin = await Fabrica.CrearUsuarioAsync(db, "Admin");
        var otro = await Fabrica.CrearUsuarioAsync(db, "Otro");

        var ex = await Assert.ThrowsAsync<ValidacionException>(() => Admin(db).CambiarEstadoAsync(admin.Id, admin.Id, false));
        Assert.Equal(CodigosError.NoPuedeDesactivarse, ex.Codigo);

        var r = await Admin(db).CambiarEstadoAsync(admin.Id, otro.Id, false);
        Assert.False(r.Activo);
        Assert.False(db.Usuarios.Single(u => u.Id == otro.Id).Activo);
    }

    [Theory]
    [InlineData(3, 5, 2, 1)] // máximo de personas menor que el mínimo
    [InlineData(3, 2, 6, 4)] // actividad en el día 4 de un plan de 3 días
    public async Task CrearPlantilla_Incoherente_LanzaPlantillaInvalida400(int dias, int min, int max, int diaActividad)
    {
        await using var db = Fabrica.CrearDb();

        var ex = await Assert.ThrowsAsync<ValidacionException>(() =>
            Admin(db).CrearPlantillaAsync(Plantilla(dias, min, max, (diaActividad, "Visita"))));

        Assert.Equal(CodigosError.PlantillaInvalida, ex.Codigo);
        Assert.Empty(db.PlantillasCatalogo);
    }

    [Fact]
    public async Task EditarPlantilla_ReemplazaLasActividades()
    {
        await using var db = Fabrica.CrearDb();
        var creada = await Admin(db).CrearPlantillaAsync(Plantilla(2, 2, 6, (1, "Centro"), (2, "Tequila")));

        var editada = await Admin(db).EditarPlantillaAsync(creada.Id, Plantilla(3, 2, 6, (3, "Tlaquepaque")) with { Activa = false });

        Assert.False(editada.Activa);
        Assert.Equal(["Tlaquepaque"], editada.Actividades.Select(a => a.Titulo));
        Assert.Single(db.ActividadesPlantilla);
    }
}
