using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.Repositories.Interfaces;

// Los Repositories son la ÚNICA capa que toca la base de datos (Entity Framework Core).
// No contienen reglas de negocio: solo consultan y guardan.

public interface IUsuarioRepository
{
    Task<Usuario?> ObtenerPorIdAsync(int id, CancellationToken ct = default);
    Task<Usuario?> ObtenerPorCorreoAsync(string correo, CancellationToken ct = default);
    Task<bool> ExisteCorreoAsync(string correo, CancellationToken ct = default);
    /// <summary>Guarda al usuario. Devuelve false si otro registro ganó el mismo correo (índice único).</summary>
    Task<bool> AgregarAsync(Usuario usuario, CancellationToken ct = default);
    Task GuardarCambiosAsync(CancellationToken ct = default);
}

/// <summary>Proyección para "Mis viajes": el viaje con datos calculados en la BD.</summary>
public sealed record ViajeConResumen(Viaje Viaje, int TotalMiembros, RolEnViaje MiRol, int Aportaron);

public interface IViajeRepository
{
    Task<Viaje?> ObtenerPorIdAsync(int id, CancellationToken ct = default);
    /// <summary>Viaje con sus miembros y el usuario de cada miembro.</summary>
    Task<Viaje?> ObtenerConMiembrosAsync(int id, CancellationToken ct = default);
    /// <summary>Viaje con sus actividades y notas, con seguimiento (para moverlas al cambiar las fechas).</summary>
    Task<Viaje?> ObtenerConItinerarioAsync(int id, CancellationToken ct = default);
    Task<Viaje?> ObtenerPorCodigoAsync(string codigo, CancellationToken ct = default);
    Task<bool> ExisteCodigoAsync(string codigo, CancellationToken ct = default);
    Task<IReadOnlyList<ViajeConResumen>> ListarPorUsuarioAsync(int usuarioId, CancellationToken ct = default);
    /// <summary>Integrantes actuales con al menos una aportación a la vaca confirmada.</summary>
    Task<int> ContarAportaronAsync(int viajeId, CancellationToken ct = default);
    /// <summary>Inserta el viaje junto con sus miembros (una sola transacción de SaveChanges).</summary>
    Task AgregarAsync(Viaje viaje, CancellationToken ct = default);
    /// <summary>Elimina el viaje; la BD borra en cascada todo lo que depende de él.</summary>
    Task EliminarAsync(Viaje viaje, CancellationToken ct = default);
    Task GuardarCambiosAsync(CancellationToken ct = default);
}

public enum ResultadoUnion { Agregado, Lleno, Duplicado }

public interface IMiembroViajeRepository
{
    Task<MiembroViaje?> ObtenerAsync(int viajeId, int usuarioId, CancellationToken ct = default);
    Task<IReadOnlyList<MiembroViaje>> ListarAsync(int viajeId, CancellationToken ct = default);
    Task<int> ContarAsync(int viajeId, CancellationToken ct = default);
    /// <summary>
    /// Agrega al miembro solo si el viaje tiene menos de <paramref name="maximo"/> integrantes.
    /// En SQL Server usa una transacción SERIALIZABLE para que dos personas que se unen al mismo
    /// tiempo no rebasen el máximo.
    /// </summary>
    Task<ResultadoUnion> AgregarSiHayCupoAsync(MiembroViaje miembro, int maximo, CancellationToken ct = default);
    Task EliminarAsync(MiembroViaje miembro, CancellationToken ct = default);
}
