using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Services;
using GoGroup.Tests.Utilidades;

namespace GoGroup.Tests;

/// <summary>Reglas de negocio de ViajeService (sección 7 del alcance de la semana 2).</summary>
public class ViajeServiceTests
{
    private static readonly DateOnly Inicio = new(2026, 12, 12);

    private static CrearViajeRequest Grupal(DateOnly? fin = null, decimal? presupuesto = 3500m) =>
        new("Mazatlán con la banda", "Mazatlán, Sinaloa", TipoViaje.Grupal, Inicio, fin ?? Inicio.AddDays(2), presupuesto);

    [Fact]
    public async Task Crear_FechaFinAnteriorAInicio_LanzaFechasInvalidas()
    {
        await using var db = Fabrica.CrearDb();
        var servicio = Fabrica.CrearViajeService(db);
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");

        var ex = await Assert.ThrowsAsync<ValidacionException>(() => servicio.CrearAsync(org.Id, Grupal(fin: Inicio.AddDays(-1))));

        Assert.Equal(CodigosError.FechasInvalidas, ex.Codigo);
        Assert.Empty(db.Viajes);
    }

    [Fact]
    public async Task Crear_PresupuestoNegativo_LanzaPresupuestoInvalido()
    {
        await using var db = Fabrica.CrearDb();
        var servicio = Fabrica.CrearViajeService(db);
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");

        var ex = await Assert.ThrowsAsync<ValidacionException>(() => servicio.CrearAsync(org.Id, Grupal(presupuesto: -1m)));

        Assert.Equal(CodigosError.PresupuestoInvalido, ex.Codigo);
    }

    [Fact]
    public async Task Crear_Grupal_GeneraCodigoSinCaracteresAmbiguosYOrganizador()
    {
        await using var db = Fabrica.CrearDb();
        var servicio = Fabrica.CrearViajeService(db);
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");

        var viaje = await servicio.CrearAsync(org.Id, Grupal());

        Assert.NotNull(viaje.CodigoInvitacion);
        Assert.Equal(6, viaje.CodigoInvitacion!.Length);
        Assert.DoesNotContain(viaje.CodigoInvitacion, c => "0O1I".Contains(c));
        var miembro = Assert.Single(viaje.Miembros);
        Assert.Equal(org.Id, miembro.UsuarioId);
        Assert.Equal(RolEnViaje.Organizador, miembro.RolEnViaje);
        Assert.Equal(RolEnViaje.Organizador, viaje.MiRol);
    }

    [Fact]
    public async Task Crear_Individual_NoTieneCodigoNiMiembrosExtra()
    {
        await using var db = Fabrica.CrearDb();
        var servicio = Fabrica.CrearViajeService(db);
        var yo = await Fabrica.CrearUsuarioAsync(db, "Jose");

        var viaje = await servicio.CrearAsync(yo.Id, Grupal() with { Tipo = TipoViaje.Individual });

        Assert.Null(viaje.CodigoInvitacion);
        Assert.Single(viaje.Miembros);
        Assert.Null(viaje.Vaca);
    }

    [Fact]
    public void GeneradorDeCodigo_NuncaUsaCaracteresAmbiguos()
    {
        var generador = new CodigoInvitacionGenerador();
        for (var i = 0; i < 2000; i++)
        {
            var codigo = generador.Generar();
            Assert.True(CodigoInvitacionGenerador.TieneFormatoValido(codigo), $"Código inválido: {codigo}");
            Assert.DoesNotContain(codigo, c => "0O1I".Contains(c));
        }
    }

    [Fact]
    public async Task Unirse_ConCodigoValido_QuedaComoParticipante()
    {
        await using var db = Fabrica.CrearDb();
        var servicio = Fabrica.CrearViajeService(db);
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var amigo = await Fabrica.CrearUsuarioAsync(db, "Jesus");
        var viaje = await servicio.CrearAsync(org.Id, Grupal());

        // El código se acepta en minúsculas y con espacios.
        var resumen = await servicio.UnirseAsync(amigo.Id, $"  {viaje.CodigoInvitacion!.ToLowerInvariant()} ");

        Assert.Equal(viaje.Id, resumen.Id);
        Assert.Equal(RolEnViaje.Participante, resumen.MiRol);
        Assert.Equal(2, resumen.TotalMiembros);
    }

    [Fact]
    public async Task Unirse_ViajeConOchoIntegrantes_LanzaViajeLleno()
    {
        await using var db = Fabrica.CrearDb();
        var servicio = Fabrica.CrearViajeService(db);
        var org = await Fabrica.CrearUsuarioAsync(db, "Org");
        var viaje = await servicio.CrearAsync(org.Id, Grupal());
        for (var i = 1; i < ViajeService.MaxIntegrantes; i++)
        {
            var u = await Fabrica.CrearUsuarioAsync(db, $"Amigo{i}");
            await servicio.UnirseAsync(u.Id, viaje.CodigoInvitacion!);
        }
        var noveno = await Fabrica.CrearUsuarioAsync(db, "Noveno");

        var ex = await Assert.ThrowsAsync<ConflictoException>(() => servicio.UnirseAsync(noveno.Id, viaje.CodigoInvitacion!));

        Assert.Equal(CodigosError.ViajeLleno, ex.Codigo);
        Assert.Equal(8, db.MiembrosViaje.Count(m => m.ViajeId == viaje.Id));
    }

    [Fact]
    public async Task Unirse_DosVeces_LanzaYaEsMiembro()
    {
        await using var db = Fabrica.CrearDb();
        var servicio = Fabrica.CrearViajeService(db);
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var amigo = await Fabrica.CrearUsuarioAsync(db, "Jesus");
        var viaje = await servicio.CrearAsync(org.Id, Grupal());
        await servicio.UnirseAsync(amigo.Id, viaje.CodigoInvitacion!);

        var ex = await Assert.ThrowsAsync<ConflictoException>(() => servicio.UnirseAsync(amigo.Id, viaje.CodigoInvitacion!));

        Assert.Equal(CodigosError.YaEsMiembro, ex.Codigo);
    }

    [Theory]
    [InlineData("ZZZZZZ")] // formato correcto pero no existe
    [InlineData("ABC")] // muy corto
    [InlineData("MZT0K1")] // contiene 0 y 1 (ambiguos)
    public async Task Unirse_CodigoInvalido_LanzaCodigoInvalido(string codigo)
    {
        await using var db = Fabrica.CrearDb();
        var servicio = Fabrica.CrearViajeService(db);
        var amigo = await Fabrica.CrearUsuarioAsync(db, "Jesus");

        var ex = await Assert.ThrowsAnyAsync<AppException>(() => servicio.UnirseAsync(amigo.Id, codigo));

        Assert.Equal(CodigosError.CodigoInvalido, ex.Codigo);
    }

    [Fact]
    public async Task Editar_ComoParticipante_LanzaSoloOrganizador()
    {
        await using var db = Fabrica.CrearDb();
        var servicio = Fabrica.CrearViajeService(db);
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var amigo = await Fabrica.CrearUsuarioAsync(db, "Jesus");
        var viaje = await servicio.CrearAsync(org.Id, Grupal());
        await servicio.UnirseAsync(amigo.Id, viaje.CodigoInvitacion!);

        var edicion = new EditarViajeRequest("Otro nombre", "Otro destino", Inicio, Inicio.AddDays(3), 100m);
        var ex = await Assert.ThrowsAsync<ProhibidoException>(() => servicio.EditarAsync(viaje.Id, amigo.Id, edicion));

        Assert.Equal(CodigosError.SoloOrganizador, ex.Codigo);
    }

    [Fact]
    public async Task Eliminar_ComoParticipante_LanzaSoloOrganizador()
    {
        await using var db = Fabrica.CrearDb();
        var servicio = Fabrica.CrearViajeService(db);
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var amigo = await Fabrica.CrearUsuarioAsync(db, "Jesus");
        var viaje = await servicio.CrearAsync(org.Id, Grupal());
        await servicio.UnirseAsync(amigo.Id, viaje.CodigoInvitacion!);

        await Assert.ThrowsAsync<ProhibidoException>(() => servicio.EliminarAsync(viaje.Id, amigo.Id));
        Assert.Single(db.Viajes);
    }

    [Fact]
    public async Task Obtener_SinSerIntegrante_LanzaNoEsMiembro()
    {
        await using var db = Fabrica.CrearDb();
        var servicio = Fabrica.CrearViajeService(db);
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var extrano = await Fabrica.CrearUsuarioAsync(db, "Extrano");
        var viaje = await servicio.CrearAsync(org.Id, Grupal());

        var ex = await Assert.ThrowsAsync<ProhibidoException>(() => servicio.ObtenerAsync(viaje.Id, extrano.Id));

        Assert.Equal(CodigosError.NoEsMiembro, ex.Codigo);
    }

    [Fact]
    public async Task QuitarMiembro_OrganizadorIntentaSalirse_LanzaError()
    {
        await using var db = Fabrica.CrearDb();
        var servicio = Fabrica.CrearViajeService(db);
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var viaje = await servicio.CrearAsync(org.Id, Grupal());

        var ex = await Assert.ThrowsAsync<ValidacionException>(() => servicio.QuitarMiembroAsync(viaje.Id, org.Id, org.Id));

        Assert.Equal(CodigosError.OrganizadorNoPuedeSalir, ex.Codigo);
    }

    [Fact]
    public async Task QuitarMiembro_ParticipanteSeSale_YParticipanteNoPuedeQuitarAOtros()
    {
        await using var db = Fabrica.CrearDb();
        var servicio = Fabrica.CrearViajeService(db);
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var a = await Fabrica.CrearUsuarioAsync(db, "Ana");
        var b = await Fabrica.CrearUsuarioAsync(db, "Beto");
        var viaje = await servicio.CrearAsync(org.Id, Grupal());
        await servicio.UnirseAsync(a.Id, viaje.CodigoInvitacion!);
        await servicio.UnirseAsync(b.Id, viaje.CodigoInvitacion!);

        await Assert.ThrowsAsync<ProhibidoException>(() => servicio.QuitarMiembroAsync(viaje.Id, b.Id, a.Id));
        await servicio.QuitarMiembroAsync(viaje.Id, a.Id, a.Id); // Ana se sale
        await servicio.QuitarMiembroAsync(viaje.Id, b.Id, org.Id); // el organizador quita a Beto

        var restantes = await servicio.ListarMiembrosAsync(viaje.Id, org.Id);
        Assert.Equal(org.Id, Assert.Single(restantes).UsuarioId);
    }

    [Fact]
    public async Task Vaca_SinPresupuesto_CuentaIntegrantesQueYaAportaron()
    {
        await using var db = Fabrica.CrearDb();
        var servicio = Fabrica.CrearViajeService(db);
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var viaje = await servicio.CrearAsync(org.Id, Grupal(presupuesto: null));
        var amigos = new List<int>();
        for (var i = 0; i < 5; i++)
        {
            var u = await Fabrica.CrearUsuarioAsync(db, $"Amigo{i}");
            await servicio.UnirseAsync(u.Id, viaje.CodigoInvitacion!);
            amigos.Add(u.Id);
        }
        // Confirman su aportación el organizador y 3 amigos: 4 de 6.
        foreach (var id in amigos.Take(3).Append(org.Id))
            db.Aportaciones.Add(new Aportacion { ViajeId = viaje.Id, UsuarioId = id, Monto = 100m, Estado = EstadoAportacion.Confirmada });
        await db.SaveChangesAsync();

        var detalle = await servicio.ObtenerAsync(viaje.Id, org.Id);
        var resumen = Assert.Single(await servicio.ListarMisViajesAsync(org.Id));

        Assert.Null(detalle.PresupuestoPorPersona);
        Assert.Equal(new VacaResponse(4, 6), detalle.Vaca);
        Assert.Equal(new VacaResponse(4, 6), resumen.Vaca);
    }

    [Fact]
    public async Task Vaca_RecienCreado_NadieHaAportado()
    {
        await using var db = Fabrica.CrearDb();
        var servicio = Fabrica.CrearViajeService(db);
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var amigo = await Fabrica.CrearUsuarioAsync(db, "Jesus");
        var viaje = await servicio.CrearAsync(org.Id, Grupal());

        var resumen = await servicio.UnirseAsync(amigo.Id, viaje.CodigoInvitacion!);

        Assert.Equal(new VacaResponse(0, 1), viaje.Vaca);
        Assert.Equal(new VacaResponse(0, 2), resumen.Vaca);
    }
}
