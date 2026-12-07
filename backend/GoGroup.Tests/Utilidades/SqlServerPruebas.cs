using GoGroup.Api.Data;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace GoGroup.Tests.Utilidades;

/// <summary>
/// Prueba que necesita SQL Server real (bloqueos, transacciones y restricciones, que EF InMemory no
/// aplica). Se omite si no hay servidor. Otra instancia: variable de entorno GOGROUP_TEST_SQL.
/// </summary>
public sealed class FactSqlServerAttribute : FactAttribute
{
    private static readonly Lazy<bool> Disponible = new(() =>
    {
        try
        {
            using var c = new SqlConnection(SqlServerPruebas.Cadena("master"));
            c.Open();
            return true;
        }
        catch (Exception)
        {
            return false;
        }
    });

    public FactSqlServerAttribute()
    {
        if (!Disponible.Value) Skip = "SQL Server no está disponible en esta computadora.";
    }
}

/// <summary>Base de datos temporal con el esquema real; se elimina al terminar la prueba.</summary>
public sealed class SqlServerPruebas : IAsyncDisposable
{
    /// <summary>Estas pruebas corren de una en una y sin otras en paralelo: crear bases a la vez satura una laptop.</summary>
    public const string Coleccion = "SQL Server";

    private readonly string _nombre = $"GoGroup_Pruebas_{Guid.NewGuid():N}";

    public static string Cadena(string baseDatos) =>
        new SqlConnectionStringBuilder(Environment.GetEnvironmentVariable("GOGROUP_TEST_SQL")
            ?? @"Server=localhost\SQLEXPRESS;Integrated Security=True;TrustServerCertificate=True")
        { InitialCatalog = baseDatos, ConnectTimeout = 90 }.ConnectionString;

    public static async Task<SqlServerPruebas> CrearAsync()
    {
        var p = new SqlServerPruebas();
        await using var db = p.Contexto();
        await db.Database.EnsureCreatedAsync();
        return p;
    }

    /// <summary>
    /// Un DbContext nuevo, como el que recibe cada petición HTTP. Tiempos largos: en una laptop con poca
    /// memoria, crear la base y abrir varias conexiones a la vez puede tardar más de un minuto.
    /// </summary>
    public GoGroupDbContext Contexto() =>
        new(new DbContextOptionsBuilder<GoGroupDbContext>().UseSqlServer(Cadena(_nombre), o => o.CommandTimeout(180)).Options);

    public async ValueTask DisposeAsync()
    {
        await using var db = Contexto();
        await db.Database.EnsureDeletedAsync();
    }
}

[CollectionDefinition(SqlServerPruebas.Coleccion, DisableParallelization = true)]
public sealed class ColeccionSqlServer;
