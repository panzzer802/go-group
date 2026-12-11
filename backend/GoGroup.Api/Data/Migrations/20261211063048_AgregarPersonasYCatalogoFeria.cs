using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace GoGroup.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AgregarPersonasYCatalogoFeria : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<byte>(
                name: "NumeroPersonas",
                table: "Viajes",
                type: "tinyint",
                nullable: false,
                defaultValue: (byte)1);

            migrationBuilder.AddColumn<string>(
                name: "Categoria",
                table: "PlantillasCatalogo",
                type: "varchar(15)",
                unicode: false,
                maxLength: 15,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Clima",
                table: "PlantillasCatalogo",
                type: "varchar(10)",
                unicode: false,
                maxLength: 10,
                nullable: true);

            migrationBuilder.UpdateData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 1,
                columns: new[] { "Categoria", "Clima" },
                values: new object[] { "Playa", "Calor" });

            migrationBuilder.UpdateData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 2,
                columns: new[] { "Categoria", "Clima" },
                values: new object[] { "Montana", "Templado" });

            migrationBuilder.UpdateData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 3,
                columns: new[] { "Categoria", "Clima" },
                values: new object[] { "Ciudad", "Templado" });

            migrationBuilder.InsertData(
                table: "PlantillasCatalogo",
                columns: new[] { "Id", "Activa", "Categoria", "Clima", "CostoEstimadoPorPersona", "Descripcion", "Destino", "DuracionDias", "ImagenUrl", "PersonasMax", "PersonasMin", "Titulo" },
                values: new object[,]
                {
                    { 4, true, "Playa", "Calor", 8900m, "Playas de la Zona Hotelera, Isla Mujeres, Chichén Itzá con cenote y snorkel en el arrecife. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Cancún, Quintana Roo", (byte)5, null, (byte)6, (byte)2, "Cancún e Isla Mujeres" },
                    { 5, true, "Playa", "Calor", 5200m, "Olas de Zicatela, clase de surf, la laguna bioluminiscente de Manialtepec y liberación de tortugas. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Puerto Escondido, Oaxaca", (byte)4, null, (byte)6, (byte)2, "Puerto Escondido: surf y laguna" },
                    { 6, true, "Playa", "Calor", 6500m, "Recorrido en lancha por las bahías, snorkel en La Entrega, cascadas de Copalitilla y una finca cafetalera. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Huatulco, Oaxaca", (byte)5, null, (byte)8, (byte)2, "Huatulco y sus bahías" },
                    { 7, true, "Playa", "Calor", 6200m, "El Malecón, Islas Marietas y la Playa del Amor, el ambiente surfero de Sayulita y el Jardín Botánico. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Puerto Vallarta, Jalisco", (byte)4, null, (byte)8, (byte)2, "Puerto Vallarta y Sayulita" },
                    { 8, true, "Playa", "Calor", 7800m, "Zona arqueológica frente al mar, Gran Cenote, velero en la Laguna de los Siete Colores y Cenote Azul. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Tulum y Bacalar, Quintana Roo", (byte)5, null, (byte)6, (byte)2, "Tulum y Bacalar" },
                    { 9, true, "Playa", "Calor", 7200m, "Malecón, Playa Balandra, nado con lobos marinos en Isla Espíritu Santo y Playa El Tecolote. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "La Paz, Baja California Sur", (byte)4, null, (byte)6, (byte)2, "La Paz: Balandra y lobos marinos" },
                    { 10, true, "Playa", "Calor", 12500m, "Una semana entre cenotes, ruinas mayas, playas y la isla de Cozumel. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Riviera Maya, Quintana Roo", (byte)7, null, (byte)6, (byte)2, "Riviera Maya a fondo" },
                    { 11, true, "Ciudad", "Templado", 4200m, "Centro Histórico, Hospicio Cabañas, Tlaquepaque y un día en el pueblo de Tequila con destilería. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Guadalajara, Jalisco", (byte)3, null, (byte)8, (byte)2, "Guadalajara y Tequila" },
                    { 12, true, "Ciudad", "Calor", 4500m, "Paseo Santa Lucía, Parque Fundidora, Grutas de García y la cascada Cola de Caballo. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Monterrey, Nuevo León", (byte)3, null, (byte)6, (byte)2, "Monterrey y sus montañas" },
                    { 13, true, "Ciudad", "Templado", 2300m, "Catedral, Biblioteca Palafoxiana, mole poblano, Talavera y la Gran Pirámide de Cholula. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Puebla, Puebla", (byte)2, null, (byte)8, (byte)1, "Puebla y Cholula exprés" },
                    { 14, true, "Ciudad", "Calor", 5600m, "Paseo de Montejo, la zona arqueológica de Uxmal, cenotes de Cuzamá e Izamal, la ciudad amarilla. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Mérida, Yucatán", (byte)4, null, (byte)6, (byte)2, "Mérida, Uxmal y cenotes" },
                    { 15, true, "Ciudad", "Templado", 4800m, "Santo Domingo, Monte Albán, Hierve el Agua, una mezcalería en Matatlán y tlayudas en el mercado. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Oaxaca de Juárez, Oaxaca", (byte)4, null, (byte)8, (byte)2, "Oaxaca: cultura y mezcal" },
                    { 16, true, "Ciudad", "Templado", 3200m, "Callejón del Beso, Museo de las Momias, funicular al Pípila, Mina de Valenciana y callejoneada. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Guanajuato, Guanajuato", (byte)3, null, (byte)8, (byte)2, "Guanajuato de callejones" },
                    { 17, true, "PuebloMagico", "Templado", 3800m, "La Parroquia, El Charco del Ingenio y un viñedo con cata. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "San Miguel de Allende, Guanajuato", (byte)2, null, (byte)6, (byte)2, "San Miguel de Allende" },
                    { 18, true, "PuebloMagico", "Templado", 2500m, "Santa Prisca, el teleférico, talleres de plata y las Grutas de Cacahuamilpa. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Taxco, Guerrero", (byte)2, null, (byte)6, (byte)1, "Taxco: plata y grutas" },
                    { 19, true, "PuebloMagico", "Templado", 2600m, "Acueducto de Querétaro, subida a la Peña de Bernal y la Ruta del Queso y Vino. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Bernal, Querétaro", (byte)2, null, (byte)8, (byte)2, "Peña de Bernal y Querétaro" },
                    { 20, true, "PuebloMagico", "Frio", 2200m, "Prismas Basálticos, Hacienda Santa María Regla, Mina de Acosta y pastes en Real del Monte. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Huasca de Ocampo, Hidalgo", (byte)2, null, (byte)8, (byte)2, "Huasca y Real del Monte" },
                    { 21, true, "PuebloMagico", "Templado", 3000m, "Velero en la presa, la cascada Velo de Novia y el centro del pueblo. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Valle de Bravo, Estado de México", (byte)2, null, (byte)8, (byte)2, "Valle de Bravo" },
                    { 22, true, "PuebloMagico", "Templado", 700m, "Un día: subida al Tepozteco, mercado y nieves. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Tepoztlán, Morelos", (byte)1, null, (byte)8, (byte)1, "Tepoztlán exprés" },
                    { 23, true, "PuebloMagico", "Frio", 5000m, "Lancha por el Cañón del Sumidero, San Juan Chamula, artesanías y los Lagos de Montebello. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "San Cristóbal de las Casas, Chiapas", (byte)4, null, (byte)6, (byte)2, "San Cristóbal y Cañón del Sumidero" },
                    { 24, true, "Montana", "Frio", 900m, "Un día en el volcán: lagunas del Sol y de la Luna, y comida en Metepec. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Nevado de Toluca, Estado de México", (byte)1, null, (byte)8, (byte)1, "Nevado de Toluca exprés" },
                    { 25, true, "Montana", "Frio", 2400m, "Cabañas en el bosque, cascada El Salto en Los Cazos, tirolesa y fogata. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Mazamitla, Jalisco", (byte)2, null, (byte)8, (byte)2, "Mazamitla entre pinos" },
                    { 26, true, "Montana", "Frio", 3500m, "Bosque de Monterreal, huertas de manzana y el Cañón de San Lorenzo. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Arteaga, Coahuila", (byte)3, null, (byte)6, (byte)2, "Sierra de Arteaga" },
                    { 27, true, "Montana", "Templado", 1900m, "Pozas termales en el cañón, la gruta, el túnel de vapor y el puente colgante. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Cardonal, Hidalgo", (byte)2, null, (byte)8, (byte)2, "Grutas de Tolantongo" },
                    { 28, true, "Desierto", "Templado", 3400m, "Túnel Ogarrio, cabalgata al Pueblo Fantasma, Willys al desierto y el atardecer en el Cerro del Quemado. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Real de Catorce, San Luis Potosí", (byte)3, null, (byte)6, (byte)2, "Real de Catorce y el desierto" },
                    { 29, true, "Desierto", "Calor", 3800m, "Pozas de agua cristalina en pleno desierto y dunas de yeso blanco. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Cuatro Ciénegas, Coahuila", (byte)3, null, (byte)6, (byte)2, "Cuatro Ciénegas" },
                    { 30, true, "Desierto", "Calor", 4600m, "Reserva de la Biosfera El Pinacate, cráter El Elegante, dunas y playa en Puerto Peñasco. Costos estimados por persona; no incluyen el viaje de ida y vuelta y pueden variar.", "Puerto Peñasco, Sonora", (byte)3, null, (byte)8, (byte)2, "Gran Desierto de Altar y Puerto Peñasco" }
                });

            migrationBuilder.InsertData(
                table: "ActividadesPlantilla",
                columns: new[] { "Id", "CostoEstimado", "Dia", "Hora", "PlantillaId", "Titulo" },
                values: new object[,]
                {
                    { 20, 0m, (byte)1, new TimeOnly(16, 0, 0), 4, "Playa Delfines y mirador de la Zona Hotelera" },
                    { 21, 700m, (byte)2, new TimeOnly(9, 0, 0), 4, "Ferry a Isla Mujeres y Playa Norte" },
                    { 22, 1600m, (byte)3, new TimeOnly(7, 30, 0), 4, "Chichén Itzá y Cenote Ik Kil" },
                    { 23, 900m, (byte)4, new TimeOnly(10, 0, 0), 4, "Snorkel en el arrecife de Puerto Morelos" },
                    { 24, 300m, (byte)5, new TimeOnly(11, 0, 0), 4, "Quinta Avenida en Playa del Carmen" },
                    { 25, 0m, (byte)1, new TimeOnly(18, 0, 0), 5, "Atardecer en Playa Zicatela" },
                    { 26, 800m, (byte)2, new TimeOnly(8, 0, 0), 5, "Clase de surf en Playa Carrizalillo" },
                    { 27, 600m, (byte)3, new TimeOnly(20, 0, 0), 5, "Laguna de Manialtepec bioluminiscente" },
                    { 28, 150m, (byte)4, new TimeOnly(17, 30, 0), 5, "Liberación de tortugas en Bacocho" },
                    { 29, 100m, (byte)1, new TimeOnly(17, 0, 0), 6, "Bahía de Santa Cruz y su mercado" },
                    { 30, 650m, (byte)2, new TimeOnly(9, 0, 0), 6, "Tour en lancha por las bahías" },
                    { 31, 450m, (byte)3, new TimeOnly(8, 0, 0), 6, "Cascadas de Copalitilla" },
                    { 32, 200m, (byte)4, new TimeOnly(10, 0, 0), 6, "Snorkel en Playa La Entrega" },
                    { 33, 500m, (byte)5, new TimeOnly(9, 0, 0), 6, "Finca cafetalera en Pluma Hidalgo" },
                    { 34, 0m, (byte)1, new TimeOnly(18, 0, 0), 7, "Malecón de Puerto Vallarta" },
                    { 35, 1800m, (byte)2, new TimeOnly(8, 0, 0), 7, "Islas Marietas y Playa del Amor" },
                    { 36, 300m, (byte)3, new TimeOnly(10, 0, 0), 7, "Sayulita: surf y pueblo" },
                    { 37, 250m, (byte)4, new TimeOnly(10, 0, 0), 7, "Jardín Botánico de Vallarta" },
                    { 38, 100m, (byte)1, new TimeOnly(8, 0, 0), 8, "Zona Arqueológica de Tulum" },
                    { 39, 500m, (byte)2, new TimeOnly(9, 0, 0), 8, "Gran Cenote" },
                    { 40, 450m, (byte)3, new TimeOnly(10, 0, 0), 8, "Velero en la Laguna de Bacalar" },
                    { 41, 150m, (byte)4, new TimeOnly(9, 0, 0), 8, "Cenote Azul y Canal de los Piratas" },
                    { 42, 0m, (byte)5, new TimeOnly(11, 0, 0), 8, "Playa Paraíso" },
                    { 43, 0m, (byte)1, new TimeOnly(18, 0, 0), 9, "Malecón de La Paz" },
                    { 44, 150m, (byte)2, new TimeOnly(9, 0, 0), 9, "Playa Balandra y el Hongo" },
                    { 45, 2200m, (byte)3, new TimeOnly(8, 0, 0), 9, "Nado con lobos marinos en Isla Espíritu Santo" },
                    { 46, 300m, (byte)4, new TimeOnly(11, 0, 0), 9, "Playa El Tecolote y mariscos" },
                    { 47, 0m, (byte)1, new TimeOnly(17, 0, 0), 10, "Playa del Carmen y Quinta Avenida" },
                    { 48, 1500m, (byte)2, new TimeOnly(9, 0, 0), 10, "Ferry a Cozumel y snorkel en Palancar" },
                    { 49, 400m, (byte)3, new TimeOnly(8, 0, 0), 10, "Cobá en bicicleta" },
                    { 50, 450m, (byte)4, new TimeOnly(10, 0, 0), 10, "Cenote Dos Ojos" },
                    { 51, 600m, (byte)5, new TimeOnly(9, 0, 0), 10, "Akumal: nado con tortugas" },
                    { 52, 650m, (byte)6, new TimeOnly(8, 0, 0), 10, "Chichén Itzá" },
                    { 53, 0m, (byte)7, new TimeOnly(11, 0, 0), 10, "Día libre en Playa Xpu-Há" },
                    { 54, 100m, (byte)1, new TimeOnly(10, 0, 0), 11, "Catedral y Hospicio Cabañas" },
                    { 55, 150m, (byte)1, new TimeOnly(18, 0, 0), 11, "Tlaquepaque y el Parián" },
                    { 56, 900m, (byte)2, new TimeOnly(9, 0, 0), 11, "Tequila: campos de agave y destilería" },
                    { 57, 150m, (byte)3, new TimeOnly(12, 0, 0), 11, "Tortas ahogadas en el Mercado San Juan de Dios" },
                    { 58, 100m, (byte)1, new TimeOnly(17, 0, 0), 12, "Paseo Santa Lucía en lancha" },
                    { 59, 200m, (byte)1, new TimeOnly(19, 0, 0), 12, "Parque Fundidora y Horno3" },
                    { 60, 250m, (byte)2, new TimeOnly(9, 0, 0), 12, "Grutas de García en teleférico" },
                    { 61, 150m, (byte)3, new TimeOnly(9, 0, 0), 12, "Cascada Cola de Caballo" },
                    { 62, 80m, (byte)1, new TimeOnly(10, 0, 0), 13, "Catedral y Biblioteca Palafoxiana" },
                    { 63, 250m, (byte)1, new TimeOnly(14, 0, 0), 13, "Mole poblano en el Centro" },
                    { 64, 100m, (byte)2, new TimeOnly(10, 0, 0), 13, "Gran Pirámide de Cholula" },
                    { 65, 150m, (byte)2, new TimeOnly(15, 0, 0), 13, "Talavera Uriarte y Barrio del Artista" },
                    { 66, 0m, (byte)1, new TimeOnly(18, 0, 0), 14, "Paseo de Montejo y Plaza Grande" },
                    { 67, 500m, (byte)2, new TimeOnly(8, 0, 0), 14, "Zona Arqueológica de Uxmal" },
                    { 68, 400m, (byte)3, new TimeOnly(9, 0, 0), 14, "Cenotes de Cuzamá en truck" },
                    { 69, 100m, (byte)4, new TimeOnly(10, 0, 0), 14, "Izamal y su convento" },
                    { 70, 100m, (byte)1, new TimeOnly(10, 0, 0), 15, "Templo de Santo Domingo y Andador Turístico" },
                    { 71, 200m, (byte)1, new TimeOnly(14, 0, 0), 15, "Mercado 20 de Noviembre" },
                    { 72, 100m, (byte)2, new TimeOnly(9, 0, 0), 15, "Zona Arqueológica de Monte Albán" },
                    { 73, 200m, (byte)3, new TimeOnly(8, 0, 0), 15, "Hierve el Agua" },
                    { 74, 400m, (byte)4, new TimeOnly(11, 0, 0), 15, "Mezcalería en Santiago Matatlán" },
                    { 75, 30m, (byte)1, new TimeOnly(11, 0, 0), 16, "Callejón del Beso y Jardín de la Unión" },
                    { 76, 150m, (byte)1, new TimeOnly(20, 0, 0), 16, "Callejoneada con estudiantina" },
                    { 77, 30m, (byte)2, new TimeOnly(10, 0, 0), 16, "Funicular al Pípila" },
                    { 78, 150m, (byte)2, new TimeOnly(13, 0, 0), 16, "Museo de las Momias" },
                    { 79, 100m, (byte)3, new TimeOnly(10, 0, 0), 16, "Mina de Valenciana" },
                    { 80, 0m, (byte)1, new TimeOnly(11, 0, 0), 17, "Parroquia de San Miguel Arcángel y el Centro" },
                    { 81, 150m, (byte)1, new TimeOnly(17, 0, 0), 17, "Jardín Botánico El Charco del Ingenio" },
                    { 82, 800m, (byte)2, new TimeOnly(12, 0, 0), 17, "Viñedo con cata" },
                    { 83, 0m, (byte)1, new TimeOnly(11, 0, 0), 18, "Templo de Santa Prisca" },
                    { 84, 0m, (byte)1, new TimeOnly(13, 0, 0), 18, "Taller de platería" },
                    { 85, 120m, (byte)1, new TimeOnly(18, 0, 0), 18, "Teleférico de Taxco" },
                    { 86, 120m, (byte)2, new TimeOnly(10, 0, 0), 18, "Grutas de Cacahuamilpa" },
                    { 87, 0m, (byte)1, new TimeOnly(10, 0, 0), 19, "Acueducto y Centro de Querétaro" },
                    { 88, 120m, (byte)1, new TimeOnly(16, 0, 0), 19, "Gorditas de maíz quebrado en Bernal" },
                    { 89, 50m, (byte)2, new TimeOnly(8, 0, 0), 19, "Subida a la Peña de Bernal" },
                    { 90, 600m, (byte)2, new TimeOnly(13, 0, 0), 19, "Ruta del Queso y Vino con cata" },
                    { 91, 150m, (byte)1, new TimeOnly(10, 0, 0), 20, "Prismas Basálticos" },
                    { 92, 100m, (byte)1, new TimeOnly(14, 0, 0), 20, "Hacienda Santa María Regla" },
                    { 93, 120m, (byte)2, new TimeOnly(10, 0, 0), 20, "Mina de Acosta" },
                    { 94, 100m, (byte)2, new TimeOnly(13, 0, 0), 20, "Pastes en Real del Monte" },
                    { 95, 400m, (byte)1, new TimeOnly(11, 0, 0), 21, "Paseo en velero por la presa" },
                    { 96, 0m, (byte)1, new TimeOnly(18, 0, 0), 21, "Centro y muelle" },
                    { 97, 50m, (byte)2, new TimeOnly(10, 0, 0), 21, "Cascada Velo de Novia" },
                    { 98, 100m, (byte)1, new TimeOnly(8, 0, 0), 22, "Subida a la pirámide del Tepozteco" },
                    { 99, 200m, (byte)1, new TimeOnly(13, 0, 0), 22, "Mercado, quesadillas y nieves" },
                    { 100, 0m, (byte)1, new TimeOnly(17, 0, 0), 23, "Andador Real de Guadalupe" },
                    { 101, 300m, (byte)2, new TimeOnly(9, 0, 0), 23, "Lancha en el Cañón del Sumidero" },
                    { 102, 100m, (byte)3, new TimeOnly(10, 0, 0), 23, "San Juan Chamula y Zinacantán" },
                    { 103, 400m, (byte)4, new TimeOnly(8, 0, 0), 23, "Lagos de Montebello" },
                    { 104, 100m, (byte)1, new TimeOnly(7, 0, 0), 24, "Lagunas del Sol y de la Luna" },
                    { 105, 250m, (byte)1, new TimeOnly(15, 0, 0), 24, "Comida en Metepec" },
                    { 106, 80m, (byte)1, new TimeOnly(11, 0, 0), 25, "Parque Los Cazos y cascada El Salto" },
                    { 107, 0m, (byte)1, new TimeOnly(20, 0, 0), 25, "Fogata en la cabaña" },
                    { 108, 300m, (byte)2, new TimeOnly(10, 0, 0), 25, "Tirolesa en el bosque" },
                    { 109, 300m, (byte)1, new TimeOnly(11, 0, 0), 26, "Bosque de Monterreal" },
                    { 110, 150m, (byte)2, new TimeOnly(10, 0, 0), 26, "Huertas de manzana y sidra" },
                    { 111, 50m, (byte)3, new TimeOnly(9, 0, 0), 26, "Cañón de San Lorenzo" },
                    { 112, 200m, (byte)1, new TimeOnly(11, 0, 0), 27, "Pozas termales y río" },
                    { 113, 0m, (byte)2, new TimeOnly(9, 0, 0), 27, "Gruta, túnel de vapor y puente colgante" },
                    { 114, 30m, (byte)1, new TimeOnly(12, 0, 0), 28, "Túnel Ogarrio y el pueblo" },
                    { 115, 350m, (byte)2, new TimeOnly(9, 0, 0), 28, "Cabalgata al Pueblo Fantasma" },
                    { 116, 300m, (byte)2, new TimeOnly(15, 0, 0), 28, "Willys al desierto de Wadley" },
                    { 117, 0m, (byte)3, new TimeOnly(18, 0, 0), 28, "Atardecer en el Cerro del Quemado" },
                    { 118, 100m, (byte)1, new TimeOnly(10, 0, 0), 29, "Poza Azul" },
                    { 119, 100m, (byte)1, new TimeOnly(17, 0, 0), 29, "Dunas de yeso" },
                    { 120, 100m, (byte)2, new TimeOnly(10, 0, 0), 29, "Nado en el Río Mezquites" },
                    { 121, 100m, (byte)3, new TimeOnly(9, 0, 0), 29, "Poza de la Becerra" },
                    { 122, 150m, (byte)1, new TimeOnly(8, 0, 0), 30, "Cráter El Elegante en El Pinacate" },
                    { 123, 0m, (byte)1, new TimeOnly(17, 0, 0), 30, "Dunas del Gran Desierto de Altar" },
                    { 124, 0m, (byte)2, new TimeOnly(10, 0, 0), 30, "Playa Sandy Beach" },
                    { 125, 350m, (byte)3, new TimeOnly(9, 0, 0), 30, "Malecón y mariscos en Puerto Peñasco" }
                });

            // Viajes grupales que ya existían: tantas personas como integrantes tienen hoy (máximo 8).
            migrationBuilder.Sql("""
                UPDATE v SET NumeroPersonas = CASE WHEN m.Total > 8 THEN 8 WHEN m.Total < 1 THEN 1 ELSE m.Total END
                FROM Viajes v JOIN (SELECT ViajeId, COUNT(*) AS Total FROM MiembrosViaje GROUP BY ViajeId) m ON m.ViajeId = v.Id
                WHERE v.Tipo = 'Grupal';
                """);

            migrationBuilder.AddCheckConstraint(
                name: "CK_Viajes_NumeroPersonas",
                table: "Viajes",
                sql: "[NumeroPersonas] BETWEEN 1 AND 8");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Viajes_NumeroPersonas",
                table: "Viajes");

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 20);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 21);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 22);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 23);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 24);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 25);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 26);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 27);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 28);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 29);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 30);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 31);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 32);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 33);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 34);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 35);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 36);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 37);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 38);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 39);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 40);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 41);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 42);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 43);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 44);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 45);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 46);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 47);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 48);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 49);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 50);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 51);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 52);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 53);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 54);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 55);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 56);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 57);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 58);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 59);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 60);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 61);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 62);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 63);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 64);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 65);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 66);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 67);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 68);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 69);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 70);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 71);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 72);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 73);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 74);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 75);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 76);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 77);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 78);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 79);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 80);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 81);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 82);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 83);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 84);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 85);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 86);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 87);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 88);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 89);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 90);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 91);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 92);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 93);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 94);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 95);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 96);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 97);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 98);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 99);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 100);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 101);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 102);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 103);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 104);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 105);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 106);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 107);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 108);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 109);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 110);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 111);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 112);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 113);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 114);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 115);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 116);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 117);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 118);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 119);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 120);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 121);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 122);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 123);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 124);

            migrationBuilder.DeleteData(
                table: "ActividadesPlantilla",
                keyColumn: "Id",
                keyValue: 125);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 4);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 5);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 6);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 7);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 8);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 9);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 10);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 11);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 12);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 13);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 14);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 15);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 16);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 17);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 18);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 19);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 20);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 21);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 22);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 23);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 24);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 25);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 26);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 27);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 28);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 29);

            migrationBuilder.DeleteData(
                table: "PlantillasCatalogo",
                keyColumn: "Id",
                keyValue: 30);

            migrationBuilder.DropColumn(
                name: "NumeroPersonas",
                table: "Viajes");

            migrationBuilder.DropColumn(
                name: "Categoria",
                table: "PlantillasCatalogo");

            migrationBuilder.DropColumn(
                name: "Clima",
                table: "PlantillasCatalogo");
        }
    }
}
