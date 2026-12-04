using System.Globalization;
using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services.Interfaces;

namespace GoGroup.Api.Services;

/// <summary>
/// Balance del viaje (RF-10, CU-03). Saldo de cada persona = lo que pagó − lo que le corresponde
/// + los pagos que hizo − los pagos que recibió. Las transferencias salen de
/// <see cref="CalculadoraBalance.CalcularTransferencias"/>.
/// </summary>
public sealed class BalanceService(
    IViajeRepository viajes,
    IMiembroViajeRepository miembros,
    IGastoRepository gastos,
    TimeProvider reloj) : IBalanceService
{
    private static readonly CultureInfo Pesos = CultureInfo.GetCultureInfo("es-MX");

    public async Task<BalanceResponse> ObtenerAsync(int viajeId, int usuarioId, CancellationToken ct = default)
    {
        await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, viajeId, usuarioId, ct);
        var datos = await CargarAsync(viajeId, ct);

        // Quien salió del viaje solo aparece si todavía tiene saldo pendiente.
        var saldos = datos.Personas.Values
            .Where(p => p.EsIntegrante || p.Saldo != 0)
            .Select(p => new SaldoResponse(p.Id, p.Nombre, p.AvatarAnimal, p.FotoUrl, p.EsIntegrante, p.Pagado, p.Corresponde, p.Saldo))
            .OrderByDescending(s => s.Saldo).ThenBy(s => s.Nombre)
            .ToList();
        var transferencias = CalculadoraBalance.CalcularTransferencias(datos.Personas.ToDictionary(p => p.Key, p => p.Value.Saldo))
            .Select(t => new TransferenciaResponse(t.De, datos.Personas[t.De].Nombre, t.A, datos.Personas[t.A].Nombre, t.Monto))
            .ToList();

        var total = datos.Gastos.Sum(g => g.Monto);
        var integrantes = datos.Personas.Values.Count(p => p.EsIntegrante);
        var promedio = integrantes == 0 ? 0 : decimal.Round(total / integrantes, 2, MidpointRounding.AwayFromZero);

        return new BalanceResponse(total, promedio, datos.Gastos.Count, saldos, transferencias,
            datos.Liquidaciones.Select(ARespuesta).ToList());
    }

    public async Task<LiquidacionResponse> RegistrarPagoAsync(int viajeId, int usuarioId, LiquidacionRequest req, CancellationToken ct = default)
    {
        var (viaje, miembro) = await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, viajeId, usuarioId, ct);
        ReglasViaje.ExigirGrupal(viaje, "Registrar pagos entre integrantes");
        int de = req.DeUsuarioId!.Value, a = req.AUsuarioId!.Value;
        var monto = decimal.Round(req.Monto!.Value, 2, MidpointRounding.AwayFromZero);

        if (de == a)
            throw new ValidacionException(CodigosError.PagoInvalido, "Una persona no puede pagarse a sí misma.");
        if (usuarioId != de && usuarioId != a && !miembro.EsOrganizador())
            throw new ProhibidoException(CodigosError.SinPermiso, "Solo quien paga, quien recibe o el organizador pueden registrar este pago.");

        // El saldo se lee y el pago se guarda dentro del mismo bloqueo: tres toques seguidos no
        // pueden registrar tres veces el mismo pago.
        return await gastos.EnExclusivaAsync(viajeId, () => GuardarPagoAsync(viajeId, de, a, monto, ct), ct);
    }

    private async Task<LiquidacionResponse> GuardarPagoAsync(int viajeId, int de, int a, decimal monto, CancellationToken ct)
    {
        // Se aceptan integrantes actuales y también quien ya salió del viaje pero dejó cuentas
        // pendientes: su deuda se puede saldar (la marca la otra persona o el organizador).
        var datos = await CargarAsync(viajeId, ct);
        if (!datos.Personas.TryGetValue(de, out var deudor) || !datos.Personas.TryGetValue(a, out var acreedor))
            throw new ValidacionException(CodigosError.ParticipanteNoEsMiembro, "Quien paga y quien recibe deben tener cuentas en este viaje.");

        // Un pago no puede dejar a nadie "al revés": no se paga más de lo que uno debe
        // ni más de lo que al otro le deben.
        var maximo = Math.Min(Math.Max(0, -deudor.Saldo), Math.Max(0, acreedor.Saldo));
        if (monto > maximo)
            throw new ValidacionException(CodigosError.MontoExcedeDeuda, maximo == 0
                ? $"{deudor.Nombre} no le debe nada a {acreedor.Nombre}."
                : $"El pago no puede ser mayor que {maximo.ToString("C", Pesos)}.");

        var liquidacion = new Liquidacion
        {
            ViajeId = viajeId,
            DeUsuarioId = de,
            AUsuarioId = a,
            Monto = monto,
            Fecha = reloj.GetUtcNow().UtcDateTime,
        };
        await gastos.AgregarLiquidacionAsync(liquidacion, ct);
        return new LiquidacionResponse(liquidacion.Id, de, deudor.Nombre, a, acreedor.Nombre, monto, liquidacion.Fecha);
    }

    // ---------- Cálculo de saldos ----------

    private sealed class Persona(int id, string nombre, string? avatarAnimal, string? fotoUrl)
    {
        public int Id { get; } = id;
        public string Nombre { get; } = nombre;
        public string? AvatarAnimal { get; } = avatarAnimal;
        public string? FotoUrl { get; } = fotoUrl;
        public bool EsIntegrante { get; set; }
        public decimal Pagado { get; set; }
        public decimal Corresponde { get; set; }
        public decimal Enviado { get; set; }
        public decimal Recibido { get; set; }
        public decimal Saldo => Pagado - Corresponde + Enviado - Recibido;
    }

    private sealed record Datos(Dictionary<int, Persona> Personas, IReadOnlyList<Gasto> Gastos, IReadOnlyList<Liquidacion> Liquidaciones);

    /// <summary>
    /// Integrantes actuales más quien haya salido del viaje pero aparezca en un gasto o un pago:
    /// así su deuda no desaparece del balance.
    /// </summary>
    private async Task<Datos> CargarAsync(int viajeId, CancellationToken ct)
    {
        var personas = new Dictionary<int, Persona>();
        Persona Obtener(Usuario u) =>
            personas.TryGetValue(u.Id, out var p) ? p : personas[u.Id] = new Persona(u.Id, u.Nombre, u.AvatarAnimal, u.FotoUrl);

        foreach (var m in await miembros.ListarAsync(viajeId, ct))
            Obtener(m.Usuario).EsIntegrante = true;

        var listaGastos = await gastos.ListarAsync(viajeId, ct);
        foreach (var g in listaGastos)
        {
            Obtener(g.PagadoPor).Pagado += g.Monto;
            foreach (var p in g.Participantes) Obtener(p.Usuario).Corresponde += p.MontoAsignado;
        }

        var liquidaciones = await gastos.ListarLiquidacionesAsync(viajeId, ct);
        foreach (var l in liquidaciones)
        {
            Obtener(l.DeUsuario).Enviado += l.Monto;
            Obtener(l.AUsuario).Recibido += l.Monto;
        }
        return new Datos(personas, listaGastos, liquidaciones);
    }

    private static LiquidacionResponse ARespuesta(Liquidacion l) =>
        new(l.Id, l.DeUsuarioId, l.DeUsuario.Nombre, l.AUsuarioId, l.AUsuario.Nombre, l.Monto, l.Fecha);
}
