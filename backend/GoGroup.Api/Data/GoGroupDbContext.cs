using GoGroup.Api.Data.Seed;
using GoGroup.Api.Models.Entities;
using Microsoft.EntityFrameworkCore;

namespace GoGroup.Api.Data;

/// <summary>
/// Contexto de Entity Framework Core con las 17 tablas del diccionario de datos (ArticulosEquipaje desde la v1.3).
/// La configuración de cada tabla (tipos, CHECK, UNIQUE, cascadas) está en Data/Configurations
/// y los datos semilla en Data/Seed.
/// </summary>
public class GoGroupDbContext(DbContextOptions<GoGroupDbContext> options) : DbContext(options)
{
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Viaje> Viajes => Set<Viaje>();
    public DbSet<MiembroViaje> MiembrosViaje => Set<MiembroViaje>();
    public DbSet<Actividad> Actividades => Set<Actividad>();
    public DbSet<Nota> Notas => Set<Nota>();
    public DbSet<Gasto> Gastos => Set<Gasto>();
    public DbSet<GastoParticipante> GastoParticipantes => Set<GastoParticipante>();
    public DbSet<Liquidacion> Liquidaciones => Set<Liquidacion>();
    public DbSet<Aportacion> Aportaciones => Set<Aportacion>();
    public DbSet<Votacion> Votaciones => Set<Votacion>();
    public DbSet<OpcionVotacion> OpcionesVotacion => Set<OpcionVotacion>();
    public DbSet<Voto> Votos => Set<Voto>();
    public DbSet<PaseLista> PasesLista => Set<PaseLista>();
    public DbSet<ConfirmacionPase> ConfirmacionesPase => Set<ConfirmacionPase>();
    public DbSet<PlantillaCatalogo> PlantillasCatalogo => Set<PlantillaCatalogo>();
    public DbSet<ActividadPlantilla> ActividadesPlantilla => Set<ActividadPlantilla>();
    public DbSet<ArticuloEquipaje> ArticulosEquipaje => Set<ArticuloEquipaje>();
    public DbSet<UsoIA> UsosIA => Set<UsoIA>();
    public DbSet<TokenPush> TokensPush => Set<TokenPush>();

    /// <summary>
    /// Todas las fechas DATETIME2 se guardan en UTC. Al leerlas, SQL Server no dice la zona,
    /// así que se marcan como UTC para que el JSON incluya la "Z" (2026-11-27T12:48:12Z).
    /// </summary>
    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<DateTime>().HaveConversion<FechaUtcConverter>();
        configurationBuilder.Properties<DateTime?>().HaveConversion<FechaUtcConverter>();
    }

    private sealed class FechaUtcConverter() : Microsoft.EntityFrameworkCore.Storage.ValueConversion.ValueConverter<DateTime, DateTime>(
        guardar => guardar.Kind == DateTimeKind.Utc ? guardar : guardar.ToUniversalTime(),
        leer => DateTime.SpecifyKind(leer, DateTimeKind.Utc));

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(GoGroupDbContext).Assembly);
        SeedData.Aplicar(modelBuilder);
        SeedCatalogo.Aplicar(modelBuilder);
    }
}
