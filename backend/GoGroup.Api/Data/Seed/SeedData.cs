using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace GoGroup.Api.Data.Seed;

/// <summary>
/// Datos semilla (se insertan con la migración):
/// - 1 usuario administrador.
/// - 3 plantillas del catálogo con destinos mexicanos y sus actividades.
/// Todos los costos son ESTIMADOS por persona en MXN (referenciales, pueden variar por temporada).
/// </summary>
public static class SeedData
{
    /// <summary>Correo del administrador semilla.</summary>
    public const string AdminCorreo = "admin@gogroup.mx";

    /// <summary>
    /// Hash que insertó la migración Inicial (HasData necesita valores fijos). Ya NO es válido:
    /// al arrancar, SemillaAdministrador lo reemplaza por el de Seed:AdminPassword o lo borra.
    /// Se conserva aquí solo para que el modelo coincida con la migración y para reconocerlo.
    /// </summary>
    public const string HashDeLaMigracion = "$2a$12$xD8tsi4TITbdWmTgfVlDNOGrt68LvbeHrdnr2IuFAmvr6KB9HMYIO";

    private static readonly DateTime FechaSemilla = new(2026, 11, 16, 0, 0, 0, DateTimeKind.Utc);

    public static void Aplicar(ModelBuilder mb)
    {
        mb.Entity<Usuario>().HasData(new Usuario
        {
            Id = 1,
            Nombre = "Administrador GO-GROUP",
            Correo = AdminCorreo,
            PasswordHash = HashDeLaMigracion,
            ProveedorAuth = ProveedorAuth.Local,
            AvatarAnimal = "buho",
            Rol = RolGlobal.Admin,
            Activo = true,
            FechaRegistro = FechaSemilla,
        });

        mb.Entity<PlantillaCatalogo>().HasData(
            new PlantillaCatalogo
            {
                Id = 1,
                Titulo = "Mazatlán playero con la banda",
                Destino = "Mazatlán, Sinaloa",
                DuracionDias = 4,
                PersonasMin = 4,
                PersonasMax = 8,
                CostoEstimadoPorPersona = 4200.00m,
                Descripcion = "Malecón, Isla de la Piedra, el Faro y mariscos en el Centro Histórico. " +
                              "Costo estimado por persona con hospedaje compartido y transporte local; no incluye vuelos ni autobús. " +
                              "Todos los costos son estimados y pueden variar.",
                ImagenUrl = null,
                Activa = true,
                Clima = ClimaViaje.Calor,
                Categoria = CategoriaDestino.Playa,
            },
            new PlantillaCatalogo
            {
                Id = 2,
                Titulo = "Barrancas del Cobre en El Chepe",
                Destino = "Creel y Divisadero, Chihuahua",
                DuracionDias = 5,
                PersonasMin = 1,
                PersonasMax = 6,
                CostoEstimadoPorPersona = 9800.00m,
                Descripcion = "Tren El Chepe Express, Parque de Aventura Barrancas del Cobre, Lago de Arareko y la Cascada de Cusárare. " +
                              "Costo estimado por persona con tren, hospedaje y entradas. Todos los costos son estimados y pueden variar.",
                ImagenUrl = null,
                Activa = true,
                Clima = ClimaViaje.Templado,
                Categoria = CategoriaDestino.Montana,
            },
            new PlantillaCatalogo
            {
                Id = 3,
                Titulo = "CDMX cultural de fin de semana",
                Destino = "Ciudad de México",
                DuracionDias = 3,
                PersonasMin = 2,
                PersonasMax = 8,
                CostoEstimadoPorPersona = 3500.00m,
                Descripcion = "Centro Histórico, Bellas Artes, Museo Nacional de Antropología, Chapultepec, Coyoacán y trajineras en Xochimilco. " +
                              "Costo estimado por persona con hospedaje compartido y Metro/Metrobús. Todos los costos son estimados y pueden variar.",
                ImagenUrl = null,
                Activa = true,
                Clima = ClimaViaje.Templado,
                Categoria = CategoriaDestino.Ciudad,
            });

        mb.Entity<ActividadPlantilla>().HasData(
            // Mazatlán (4 días)
            Act(1, 1, 1, 18, 0, "Atardecer en el Malecón y Olas Altas", 0m),
            Act(2, 1, 1, 20, 30, "Cena de mariscos en el Centro Histórico", 350m),
            Act(3, 1, 2, 10, 0, "Lancha a la Isla de la Piedra y día de playa", 400m),
            Act(4, 1, 2, 19, 0, "Paseo en pulmonía por la Zona Dorada", 120m),
            Act(5, 1, 3, 7, 0, "Subida al Faro de Mazatlán", 50m),
            Act(6, 1, 3, 13, 0, "Aguachile en el Mercado Pino Suárez", 200m),
            Act(7, 1, 4, 11, 0, "Acuario Mar de Cortés", 350m),

            // Barrancas del Cobre (5 días)
            Act(8, 2, 1, 6, 0, "Tren El Chepe Express de Los Mochis a Divisadero", 3800m),
            Act(9, 2, 2, 9, 0, "Teleférico del Parque de Aventura Barrancas del Cobre", 450m),
            Act(10, 2, 2, 11, 0, "Tirolesa ZipRider sobre las barrancas", 1300m),
            Act(11, 2, 3, 10, 0, "Lago de Arareko y Valle de los Hongos", 100m),
            Act(12, 2, 4, 9, 30, "Caminata a la Cascada de Cusárare", 80m),
            Act(13, 2, 5, 12, 0, "Artesanías rarámuri en Creel y regreso", 300m),

            // CDMX (3 días)
            Act(14, 3, 1, 10, 0, "Zócalo, Catedral y Museo del Templo Mayor", 100m),
            Act(15, 3, 1, 17, 0, "Palacio de Bellas Artes y Torre Latinoamericana", 250m),
            Act(16, 3, 2, 10, 0, "Museo Nacional de Antropología", 100m),
            Act(17, 3, 2, 14, 0, "Castillo de Chapultepec", 100m),
            Act(18, 3, 3, 10, 0, "Trajinera en Xochimilco (costo compartido)", 250m),
            Act(19, 3, 3, 15, 0, "Coyoacán y Museo Frida Kahlo", 320m));
    }

    private static ActividadPlantilla Act(int id, int plantillaId, byte dia, int hora, int minuto, string titulo, decimal costo) => new()
    {
        Id = id,
        PlantillaId = plantillaId,
        Dia = dia,
        Hora = new TimeOnly(hora, minuto),
        Titulo = titulo,
        CostoEstimado = costo,
    };
}
