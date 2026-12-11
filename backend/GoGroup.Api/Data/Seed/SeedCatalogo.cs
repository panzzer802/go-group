using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace GoGroup.Api.Data.Seed;

/// <summary>
/// Catálogo ampliado para la feria: plantillas por todo México (playa, ciudad, montaña, pueblo mágico y
/// desierto) con duraciones, precios y grupos variados. Los ids son fijos (HasData): las plantillas van
/// del 4 en adelante y sus actividades del 20 en adelante, en el orden en que aparecen aquí.
/// Todos los costos son estimados por persona y pueden variar.
/// </summary>
public static class SeedCatalogo
{
    private const string Nota = " Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.";

    private sealed record Act(byte Dia, int Hora, int Minuto, string Titulo, decimal Costo);

    private sealed record Plantilla(string Titulo, string Destino, byte Dias, byte Min, byte Max, decimal Costo,
        ClimaViaje Clima, CategoriaDestino Categoria, string Descripcion, Act[] Actividades);

    private static readonly Plantilla[] Plantillas =
    [
        new("Cancún e Isla Mujeres", "Cancún, Quintana Roo", 5, 2, 6, 8900m, ClimaViaje.Calor, CategoriaDestino.Playa,
            "Playas de la Zona Hotelera, Isla Mujeres, Chichén Itzá con cenote y snorkel en el arrecife.",
            [new(1, 16, 0, "Playa Delfines y mirador de la Zona Hotelera", 0m), new(2, 9, 0, "Ferry a Isla Mujeres y Playa Norte", 700m),
             new(3, 7, 30, "Chichén Itzá y Cenote Ik Kil", 1600m), new(4, 10, 0, "Snorkel en el arrecife de Puerto Morelos", 900m),
             new(5, 11, 0, "Quinta Avenida en Playa del Carmen", 300m)]),
        new("Puerto Escondido: surf y laguna", "Puerto Escondido, Oaxaca", 4, 2, 6, 5200m, ClimaViaje.Calor, CategoriaDestino.Playa,
            "Olas de Zicatela, clase de surf, la laguna bioluminiscente de Manialtepec y liberación de tortugas.",
            [new(1, 18, 0, "Atardecer en Playa Zicatela", 0m), new(2, 8, 0, "Clase de surf en Playa Carrizalillo", 800m),
             new(3, 20, 0, "Laguna de Manialtepec bioluminiscente", 600m), new(4, 17, 30, "Liberación de tortugas en Bacocho", 150m)]),
        new("Huatulco y sus bahías", "Huatulco, Oaxaca", 5, 2, 8, 6500m, ClimaViaje.Calor, CategoriaDestino.Playa,
            "Recorrido en lancha por las bahías, snorkel en La Entrega, cascadas de Copalitilla y una finca cafetalera.",
            [new(1, 17, 0, "Bahía de Santa Cruz y su mercado", 100m), new(2, 9, 0, "Tour en lancha por las bahías", 650m),
             new(3, 8, 0, "Cascadas de Copalitilla", 450m), new(4, 10, 0, "Snorkel en Playa La Entrega", 200m),
             new(5, 9, 0, "Finca cafetalera en Pluma Hidalgo", 500m)]),
        new("Puerto Vallarta y Sayulita", "Puerto Vallarta, Jalisco", 4, 2, 8, 6200m, ClimaViaje.Calor, CategoriaDestino.Playa,
            "El Malecón, Islas Marietas y la Playa del Amor, el ambiente surfero de Sayulita y el Jardín Botánico.",
            [new(1, 18, 0, "Malecón de Puerto Vallarta", 0m), new(2, 8, 0, "Islas Marietas y Playa del Amor", 1800m),
             new(3, 10, 0, "Sayulita: surf y pueblo", 300m), new(4, 10, 0, "Jardín Botánico de Vallarta", 250m)]),
        new("Tulum y Bacalar", "Tulum y Bacalar, Quintana Roo", 5, 2, 6, 7800m, ClimaViaje.Calor, CategoriaDestino.Playa,
            "Zona arqueológica frente al mar, Gran Cenote, velero en la Laguna de los Siete Colores y Cenote Azul.",
            [new(1, 8, 0, "Zona Arqueológica de Tulum", 100m), new(2, 9, 0, "Gran Cenote", 500m), new(3, 10, 0, "Velero en la Laguna de Bacalar", 450m),
             new(4, 9, 0, "Cenote Azul y Canal de los Piratas", 150m), new(5, 11, 0, "Playa Paraíso", 0m)]),
        new("La Paz: Balandra y lobos marinos", "La Paz, Baja California Sur", 4, 2, 6, 7200m, ClimaViaje.Calor, CategoriaDestino.Playa,
            "Malecón, Playa Balandra, nado con lobos marinos en Isla Espíritu Santo y Playa El Tecolote.",
            [new(1, 18, 0, "Malecón de La Paz", 0m), new(2, 9, 0, "Playa Balandra y el Hongo", 150m),
             new(3, 8, 0, "Nado con lobos marinos en Isla Espíritu Santo", 2200m), new(4, 11, 0, "Playa El Tecolote y mariscos", 300m)]),
        new("Riviera Maya a fondo", "Riviera Maya, Quintana Roo", 7, 2, 6, 12500m, ClimaViaje.Calor, CategoriaDestino.Playa,
            "Una semana entre cenotes, ruinas mayas, playas y la isla de Cozumel.",
            [new(1, 17, 0, "Playa del Carmen y Quinta Avenida", 0m), new(2, 9, 0, "Ferry a Cozumel y snorkel en Palancar", 1500m),
             new(3, 8, 0, "Cobá en bicicleta", 400m), new(4, 10, 0, "Cenote Dos Ojos", 450m), new(5, 9, 0, "Akumal: nado con tortugas", 600m),
             new(6, 8, 0, "Chichén Itzá", 650m), new(7, 11, 0, "Día libre en Playa Xpu-Há", 0m)]),

        new("Guadalajara y Tequila", "Guadalajara, Jalisco", 3, 2, 8, 4200m, ClimaViaje.Templado, CategoriaDestino.Ciudad,
            "Centro Histórico, Hospicio Cabañas, Tlaquepaque y un día en el pueblo de Tequila con destilería.",
            [new(1, 10, 0, "Catedral y Hospicio Cabañas", 100m), new(1, 18, 0, "Tlaquepaque y el Parián", 150m),
             new(2, 9, 0, "Tequila: campos de agave y destilería", 900m), new(3, 12, 0, "Tortas ahogadas en el Mercado San Juan de Dios", 150m)]),
        new("Monterrey y sus montañas", "Monterrey, Nuevo León", 3, 2, 6, 4500m, ClimaViaje.Calor, CategoriaDestino.Ciudad,
            "Paseo Santa Lucía, Parque Fundidora, Grutas de García y la cascada Cola de Caballo.",
            [new(1, 17, 0, "Paseo Santa Lucía en lancha", 100m), new(1, 19, 0, "Parque Fundidora y Horno3", 200m),
             new(2, 9, 0, "Grutas de García en teleférico", 250m), new(3, 9, 0, "Cascada Cola de Caballo", 150m)]),
        new("Puebla y Cholula exprés", "Puebla, Puebla", 2, 1, 8, 2300m, ClimaViaje.Templado, CategoriaDestino.Ciudad,
            "Catedral, Biblioteca Palafoxiana, mole poblano, Talavera y la Gran Pirámide de Cholula.",
            [new(1, 10, 0, "Catedral y Biblioteca Palafoxiana", 80m), new(1, 14, 0, "Mole poblano en el Centro", 250m),
             new(2, 10, 0, "Gran Pirámide de Cholula", 100m), new(2, 15, 0, "Talavera Uriarte y Barrio del Artista", 150m)]),
        new("Mérida, Uxmal y cenotes", "Mérida, Yucatán", 4, 2, 6, 5600m, ClimaViaje.Calor, CategoriaDestino.Ciudad,
            "Paseo de Montejo, la zona arqueológica de Uxmal, cenotes de Cuzamá e Izamal, la ciudad amarilla.",
            [new(1, 18, 0, "Paseo de Montejo y Plaza Grande", 0m), new(2, 8, 0, "Zona Arqueológica de Uxmal", 500m),
             new(3, 9, 0, "Cenotes de Cuzamá en truck", 400m), new(4, 10, 0, "Izamal y su convento", 100m)]),
        new("Oaxaca: cultura y mezcal", "Oaxaca de Juárez, Oaxaca", 4, 2, 8, 4800m, ClimaViaje.Templado, CategoriaDestino.Ciudad,
            "Santo Domingo, Monte Albán, Hierve el Agua, una mezcalería en Matatlán y tlayudas en el mercado.",
            [new(1, 10, 0, "Templo de Santo Domingo y Andador Turístico", 100m), new(1, 14, 0, "Mercado 20 de Noviembre", 200m),
             new(2, 9, 0, "Zona Arqueológica de Monte Albán", 100m), new(3, 8, 0, "Hierve el Agua", 200m),
             new(4, 11, 0, "Mezcalería en Santiago Matatlán", 400m)]),
        new("Guanajuato de callejones", "Guanajuato, Guanajuato", 3, 2, 8, 3200m, ClimaViaje.Templado, CategoriaDestino.Ciudad,
            "Callejón del Beso, Museo de las Momias, funicular al Pípila, Mina de Valenciana y callejoneada.",
            [new(1, 11, 0, "Callejón del Beso y Jardín de la Unión", 30m), new(1, 20, 0, "Callejoneada con estudiantina", 150m),
             new(2, 10, 0, "Funicular al Pípila", 30m), new(2, 13, 0, "Museo de las Momias", 150m), new(3, 10, 0, "Mina de Valenciana", 100m)]),

        new("San Miguel de Allende", "San Miguel de Allende, Guanajuato", 2, 2, 6, 3800m, ClimaViaje.Templado, CategoriaDestino.PuebloMagico,
            "La Parroquia, El Charco del Ingenio y un viñedo con cata.",
            [new(1, 11, 0, "Parroquia de San Miguel Arcángel y el Centro", 0m), new(1, 17, 0, "Jardín Botánico El Charco del Ingenio", 150m),
             new(2, 12, 0, "Viñedo con cata", 800m)]),
        new("Taxco: plata y grutas", "Taxco, Guerrero", 2, 1, 6, 2500m, ClimaViaje.Templado, CategoriaDestino.PuebloMagico,
            "Santa Prisca, el teleférico, talleres de plata y las Grutas de Cacahuamilpa.",
            [new(1, 11, 0, "Templo de Santa Prisca", 0m), new(1, 13, 0, "Taller de platería", 0m), new(1, 18, 0, "Teleférico de Taxco", 120m),
             new(2, 10, 0, "Grutas de Cacahuamilpa", 120m)]),
        new("Peña de Bernal y Querétaro", "Bernal, Querétaro", 2, 2, 8, 2600m, ClimaViaje.Templado, CategoriaDestino.PuebloMagico,
            "Acueducto de Querétaro, subida a la Peña de Bernal y la Ruta del Queso y Vino.",
            [new(1, 10, 0, "Acueducto y Centro de Querétaro", 0m), new(1, 16, 0, "Gorditas de maíz quebrado en Bernal", 120m),
             new(2, 8, 0, "Subida a la Peña de Bernal", 50m), new(2, 13, 0, "Ruta del Queso y Vino con cata", 600m)]),
        new("Huasca y Real del Monte", "Huasca de Ocampo, Hidalgo", 2, 2, 8, 2200m, ClimaViaje.Frio, CategoriaDestino.PuebloMagico,
            "Prismas Basálticos, Hacienda Santa María Regla, Mina de Acosta y pastes en Real del Monte.",
            [new(1, 10, 0, "Prismas Basálticos", 150m), new(1, 14, 0, "Hacienda Santa María Regla", 100m),
             new(2, 10, 0, "Mina de Acosta", 120m), new(2, 13, 0, "Pastes en Real del Monte", 100m)]),
        new("Valle de Bravo", "Valle de Bravo, Estado de México", 2, 2, 8, 3000m, ClimaViaje.Templado, CategoriaDestino.PuebloMagico,
            "Velero en la presa, la cascada Velo de Novia y el centro del pueblo.",
            [new(1, 11, 0, "Paseo en velero por la presa", 400m), new(1, 18, 0, "Centro y muelle", 0m), new(2, 10, 0, "Cascada Velo de Novia", 50m)]),
        new("Tepoztlán exprés", "Tepoztlán, Morelos", 1, 1, 8, 700m, ClimaViaje.Templado, CategoriaDestino.PuebloMagico,
            "Un día: subida al Tepozteco, mercado y nieves.",
            [new(1, 8, 0, "Subida a la pirámide del Tepozteco", 100m), new(1, 13, 0, "Mercado, quesadillas y nieves", 200m)]),
        new("San Cristóbal y Cañón del Sumidero", "San Cristóbal de las Casas, Chiapas", 4, 2, 6, 5000m, ClimaViaje.Frio, CategoriaDestino.PuebloMagico,
            "Lancha por el Cañón del Sumidero, San Juan Chamula, artesanías y los Lagos de Montebello.",
            [new(1, 17, 0, "Andador Real de Guadalupe", 0m), new(2, 9, 0, "Lancha en el Cañón del Sumidero", 300m),
             new(3, 10, 0, "San Juan Chamula y Zinacantán", 100m), new(4, 8, 0, "Lagos de Montebello", 400m)]),

        new("Nevado de Toluca exprés", "Nevado de Toluca, Estado de México", 1, 1, 8, 900m, ClimaViaje.Frio, CategoriaDestino.Montana,
            "Un día en el volcán: lagunas del Sol y de la Luna, y comida en Metepec.",
            [new(1, 7, 0, "Lagunas del Sol y de la Luna", 100m), new(1, 15, 0, "Comida en Metepec", 250m)]),
        new("Mazamitla entre pinos", "Mazamitla, Jalisco", 2, 2, 8, 2400m, ClimaViaje.Frio, CategoriaDestino.Montana,
            "Cabañas en el bosque, cascada El Salto en Los Cazos, tirolesa y fogata.",
            [new(1, 11, 0, "Parque Los Cazos y cascada El Salto", 80m), new(1, 20, 0, "Fogata en la cabaña", 0m), new(2, 10, 0, "Tirolesa en el bosque", 300m)]),
        new("Sierra de Arteaga", "Arteaga, Coahuila", 3, 2, 6, 3500m, ClimaViaje.Frio, CategoriaDestino.Montana,
            "Bosque de Monterreal, huertas de manzana y el Cañón de San Lorenzo.",
            [new(1, 11, 0, "Bosque de Monterreal", 300m), new(2, 10, 0, "Huertas de manzana y sidra", 150m), new(3, 9, 0, "Cañón de San Lorenzo", 50m)]),
        new("Grutas de Tolantongo", "Cardonal, Hidalgo", 2, 2, 8, 1900m, ClimaViaje.Templado, CategoriaDestino.Montana,
            "Pozas termales en el cañón, la gruta, el túnel de vapor y el puente colgante.",
            [new(1, 11, 0, "Pozas termales y río", 200m), new(2, 9, 0, "Gruta, túnel de vapor y puente colgante", 0m)]),

        new("Real de Catorce y el desierto", "Real de Catorce, San Luis Potosí", 3, 2, 6, 3400m, ClimaViaje.Templado, CategoriaDestino.Desierto,
            "Túnel Ogarrio, cabalgata al Pueblo Fantasma, Willys al desierto y el atardecer en el Cerro del Quemado.",
            [new(1, 12, 0, "Túnel Ogarrio y el pueblo", 30m), new(2, 9, 0, "Cabalgata al Pueblo Fantasma", 350m),
             new(2, 15, 0, "Willys al desierto de Wadley", 300m), new(3, 18, 0, "Atardecer en el Cerro del Quemado", 0m)]),
        new("Cuatro Ciénegas", "Cuatro Ciénegas, Coahuila", 3, 2, 6, 3800m, ClimaViaje.Calor, CategoriaDestino.Desierto,
            "Pozas de agua cristalina en pleno desierto y dunas de yeso blanco.",
            [new(1, 10, 0, "Poza Azul", 100m), new(1, 17, 0, "Dunas de yeso", 100m), new(2, 10, 0, "Nado en el Río Mezquites", 100m),
             new(3, 9, 0, "Poza de la Becerra", 100m)]),
        new("Gran Desierto de Altar y Puerto Peñasco", "Puerto Peñasco, Sonora", 3, 2, 8, 4600m, ClimaViaje.Calor, CategoriaDestino.Desierto,
            "Reserva de la Biosfera El Pinacate, cráter El Elegante, dunas y playa en Puerto Peñasco.",
            [new(1, 8, 0, "Cráter El Elegante en El Pinacate", 150m), new(1, 17, 0, "Dunas del Gran Desierto de Altar", 0m),
             new(2, 10, 0, "Playa Sandy Beach", 0m), new(3, 9, 0, "Malecón y mariscos en Puerto Peñasco", 350m)]),
    ];

    public static void Aplicar(ModelBuilder mb)
    {
        var plantillas = new List<PlantillaCatalogo>();
        var actividades = new List<ActividadPlantilla>();
        var idActividad = 20;
        for (var i = 0; i < Plantillas.Length; i++)
        {
            var p = Plantillas[i];
            var id = 4 + i;
            plantillas.Add(new PlantillaCatalogo
            {
                Id = id,
                Titulo = p.Titulo,
                Destino = p.Destino,
                DuracionDias = p.Dias,
                PersonasMin = p.Min,
                PersonasMax = p.Max,
                CostoEstimadoPorPersona = p.Costo,
                Descripcion = p.Descripcion + Nota,
                Activa = true,
                Clima = p.Clima,
                Categoria = p.Categoria,
            });
            foreach (var a in p.Actividades)
                actividades.Add(new ActividadPlantilla
                {
                    Id = idActividad++,
                    PlantillaId = id,
                    Dia = a.Dia,
                    Hora = new TimeOnly(a.Hora, a.Minuto),
                    Titulo = a.Titulo,
                    CostoEstimado = a.Costo,
                });
        }
        mb.Entity<PlantillaCatalogo>().HasData(plantillas);
        mb.Entity<ActividadPlantilla>().HasData(actividades);
    }
}
