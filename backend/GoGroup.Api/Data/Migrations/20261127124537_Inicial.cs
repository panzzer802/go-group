using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace GoGroup.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class Inicial : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "PlantillasCatalogo",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Titulo = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Destino = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    DuracionDias = table.Column<byte>(type: "tinyint", nullable: false),
                    PersonasMin = table.Column<byte>(type: "tinyint", nullable: false),
                    PersonasMax = table.Column<byte>(type: "tinyint", nullable: false),
                    CostoEstimadoPorPersona = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: false),
                    Descripcion = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    ImagenUrl = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    Activa = table.Column<bool>(type: "bit", nullable: false, defaultValue: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PlantillasCatalogo", x => x.Id);
                    table.CheckConstraint("CK_PlantillasCatalogo_Costo", "[CostoEstimadoPorPersona] >= 0");
                    table.CheckConstraint("CK_PlantillasCatalogo_DuracionDias", "[DuracionDias] BETWEEN 1 AND 30");
                    table.CheckConstraint("CK_PlantillasCatalogo_PersonasMax", "[PersonasMax] >= [PersonasMin] AND [PersonasMax] <= 8");
                    table.CheckConstraint("CK_PlantillasCatalogo_PersonasMin", "[PersonasMin] BETWEEN 1 AND 8");
                });

            migrationBuilder.CreateTable(
                name: "Usuarios",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Nombre = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    Correo = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    PasswordHash = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    ProveedorAuth = table.Column<string>(type: "varchar(10)", unicode: false, maxLength: 10, nullable: false),
                    FotoUrl = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    AvatarAnimal = table.Column<string>(type: "varchar(30)", unicode: false, maxLength: 30, nullable: true),
                    AvatarAccesorios = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    Rol = table.Column<string>(type: "varchar(15)", unicode: false, maxLength: 15, nullable: false, defaultValue: "Usuario"),
                    Activo = table.Column<bool>(type: "bit", nullable: false, defaultValue: true),
                    FechaRegistro = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "SYSUTCDATETIME()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Usuarios", x => x.Id);
                    table.CheckConstraint("CK_Usuarios_ProveedorAuth", "[ProveedorAuth] IN ('Local','Google')");
                    table.CheckConstraint("CK_Usuarios_Rol", "[Rol] IN ('Usuario','Admin')");
                });

            migrationBuilder.CreateTable(
                name: "ActividadesPlantilla",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    PlantillaId = table.Column<int>(type: "int", nullable: false),
                    Dia = table.Column<byte>(type: "tinyint", nullable: false),
                    Hora = table.Column<TimeOnly>(type: "time", nullable: true),
                    Titulo = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    CostoEstimado = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ActividadesPlantilla", x => x.Id);
                    table.CheckConstraint("CK_ActividadesPlantilla_CostoEstimado", "[CostoEstimado] >= 0");
                    table.CheckConstraint("CK_ActividadesPlantilla_Dia", "[Dia] >= 1");
                    table.ForeignKey(
                        name: "FK_ActividadesPlantilla_PlantillasCatalogo_PlantillaId",
                        column: x => x.PlantillaId,
                        principalTable: "PlantillasCatalogo",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Viajes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Nombre = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    Destino = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    Tipo = table.Column<string>(type: "varchar(10)", unicode: false, maxLength: 10, nullable: false),
                    FechaInicio = table.Column<DateOnly>(type: "date", nullable: false),
                    FechaFin = table.Column<DateOnly>(type: "date", nullable: false),
                    PresupuestoPorPersona = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: true),
                    CodigoInvitacion = table.Column<string>(type: "char(6)", unicode: false, fixedLength: true, maxLength: 6, nullable: true),
                    PlantillaId = table.Column<int>(type: "int", nullable: true),
                    CreadoPorId = table.Column<int>(type: "int", nullable: false),
                    FechaCreacion = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "SYSUTCDATETIME()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Viajes", x => x.Id);
                    table.CheckConstraint("CK_Viajes_Fechas", "[FechaFin] >= [FechaInicio]");
                    table.CheckConstraint("CK_Viajes_Presupuesto", "[PresupuestoPorPersona] >= 0");
                    table.CheckConstraint("CK_Viajes_Tipo", "[Tipo] IN ('Individual','Grupal')");
                    table.ForeignKey(
                        name: "FK_Viajes_PlantillasCatalogo_PlantillaId",
                        column: x => x.PlantillaId,
                        principalTable: "PlantillasCatalogo",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_Viajes_Usuarios_CreadoPorId",
                        column: x => x.CreadoPorId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Actividades",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ViajeId = table.Column<int>(type: "int", nullable: false),
                    Titulo = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Descripcion = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    Fecha = table.Column<DateOnly>(type: "date", nullable: false),
                    HoraInicio = table.Column<TimeOnly>(type: "time", nullable: true),
                    Lugar = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    CostoEstimado = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: true),
                    CreadoPorId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Actividades", x => x.Id);
                    table.CheckConstraint("CK_Actividades_CostoEstimado", "[CostoEstimado] >= 0");
                    table.ForeignKey(
                        name: "FK_Actividades_Usuarios_CreadoPorId",
                        column: x => x.CreadoPorId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Actividades_Viajes_ViajeId",
                        column: x => x.ViajeId,
                        principalTable: "Viajes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Aportaciones",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ViajeId = table.Column<int>(type: "int", nullable: false),
                    UsuarioId = table.Column<int>(type: "int", nullable: false),
                    Monto = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: false),
                    ComprobanteUrl = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    Estado = table.Column<string>(type: "varchar(12)", unicode: false, maxLength: 12, nullable: false, defaultValue: "Pendiente"),
                    Fecha = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Aportaciones", x => x.Id);
                    table.CheckConstraint("CK_Aportaciones_Estado", "[Estado] IN ('Pendiente','Confirmada')");
                    table.CheckConstraint("CK_Aportaciones_Monto", "[Monto] > 0");
                    table.ForeignKey(
                        name: "FK_Aportaciones_Usuarios_UsuarioId",
                        column: x => x.UsuarioId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Aportaciones_Viajes_ViajeId",
                        column: x => x.ViajeId,
                        principalTable: "Viajes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Gastos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ViajeId = table.Column<int>(type: "int", nullable: false),
                    PagadoPorId = table.Column<int>(type: "int", nullable: false),
                    Concepto = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Monto = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: false),
                    Categoria = table.Column<string>(type: "varchar(20)", unicode: false, maxLength: 20, nullable: false),
                    Fecha = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Gastos", x => x.Id);
                    table.CheckConstraint("CK_Gastos_Categoria", "[Categoria] IN ('Transporte','Hospedaje','Comida','Actividades','Otros')");
                    table.CheckConstraint("CK_Gastos_Monto", "[Monto] > 0");
                    table.ForeignKey(
                        name: "FK_Gastos_Usuarios_PagadoPorId",
                        column: x => x.PagadoPorId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Gastos_Viajes_ViajeId",
                        column: x => x.ViajeId,
                        principalTable: "Viajes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Liquidaciones",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ViajeId = table.Column<int>(type: "int", nullable: false),
                    DeUsuarioId = table.Column<int>(type: "int", nullable: false),
                    AUsuarioId = table.Column<int>(type: "int", nullable: false),
                    Monto = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: false),
                    Fecha = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Liquidaciones", x => x.Id);
                    table.CheckConstraint("CK_Liquidaciones_Monto", "[Monto] > 0");
                    table.CheckConstraint("CK_Liquidaciones_Usuarios", "[AUsuarioId] <> [DeUsuarioId]");
                    table.ForeignKey(
                        name: "FK_Liquidaciones_Usuarios_AUsuarioId",
                        column: x => x.AUsuarioId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Liquidaciones_Usuarios_DeUsuarioId",
                        column: x => x.DeUsuarioId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Liquidaciones_Viajes_ViajeId",
                        column: x => x.ViajeId,
                        principalTable: "Viajes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "MiembrosViaje",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ViajeId = table.Column<int>(type: "int", nullable: false),
                    UsuarioId = table.Column<int>(type: "int", nullable: false),
                    RolEnViaje = table.Column<string>(type: "varchar(15)", unicode: false, maxLength: 15, nullable: false),
                    Confirmado = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    FechaUnion = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "SYSUTCDATETIME()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MiembrosViaje", x => x.Id);
                    table.CheckConstraint("CK_MiembrosViaje_RolEnViaje", "[RolEnViaje] IN ('Organizador','Participante')");
                    table.ForeignKey(
                        name: "FK_MiembrosViaje_Usuarios_UsuarioId",
                        column: x => x.UsuarioId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_MiembrosViaje_Viajes_ViajeId",
                        column: x => x.ViajeId,
                        principalTable: "Viajes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "PasesLista",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ViajeId = table.Column<int>(type: "int", nullable: false),
                    Mensaje = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false, defaultValue: "¿Ya están todos?"),
                    CreadoPorId = table.Column<int>(type: "int", nullable: false),
                    FechaHora = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PasesLista", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PasesLista_Usuarios_CreadoPorId",
                        column: x => x.CreadoPorId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_PasesLista_Viajes_ViajeId",
                        column: x => x.ViajeId,
                        principalTable: "Viajes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Votaciones",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ViajeId = table.Column<int>(type: "int", nullable: false),
                    Pregunta = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    CreadaPorId = table.Column<int>(type: "int", nullable: false),
                    Abierta = table.Column<bool>(type: "bit", nullable: false, defaultValue: true),
                    FechaCierre = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Votaciones", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Votaciones_Usuarios_CreadaPorId",
                        column: x => x.CreadaPorId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Votaciones_Viajes_ViajeId",
                        column: x => x.ViajeId,
                        principalTable: "Viajes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Notas",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ViajeId = table.Column<int>(type: "int", nullable: false),
                    ActividadId = table.Column<int>(type: "int", nullable: true),
                    Fecha = table.Column<DateOnly>(type: "date", nullable: true),
                    UsuarioId = table.Column<int>(type: "int", nullable: false),
                    Contenido = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    FechaCreacion = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "SYSUTCDATETIME()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Notas", x => x.Id);
                    table.CheckConstraint("CK_Notas_DiaOActividad", "[ActividadId] IS NOT NULL OR [Fecha] IS NOT NULL");
                    table.ForeignKey(
                        name: "FK_Notas_Actividades_ActividadId",
                        column: x => x.ActividadId,
                        principalTable: "Actividades",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_Notas_Usuarios_UsuarioId",
                        column: x => x.UsuarioId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Notas_Viajes_ViajeId",
                        column: x => x.ViajeId,
                        principalTable: "Viajes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "GastoParticipantes",
                columns: table => new
                {
                    GastoId = table.Column<int>(type: "int", nullable: false),
                    UsuarioId = table.Column<int>(type: "int", nullable: false),
                    MontoAsignado = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GastoParticipantes", x => new { x.GastoId, x.UsuarioId });
                    table.CheckConstraint("CK_GastoParticipantes_MontoAsignado", "[MontoAsignado] >= 0");
                    table.ForeignKey(
                        name: "FK_GastoParticipantes_Gastos_GastoId",
                        column: x => x.GastoId,
                        principalTable: "Gastos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_GastoParticipantes_Usuarios_UsuarioId",
                        column: x => x.UsuarioId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ConfirmacionesPase",
                columns: table => new
                {
                    PaseListaId = table.Column<int>(type: "int", nullable: false),
                    UsuarioId = table.Column<int>(type: "int", nullable: false),
                    FechaHora = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ConfirmacionesPase", x => new { x.PaseListaId, x.UsuarioId });
                    table.ForeignKey(
                        name: "FK_ConfirmacionesPase_PasesLista_PaseListaId",
                        column: x => x.PaseListaId,
                        principalTable: "PasesLista",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ConfirmacionesPase_Usuarios_UsuarioId",
                        column: x => x.UsuarioId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "OpcionesVotacion",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    VotacionId = table.Column<int>(type: "int", nullable: false),
                    Texto = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OpcionesVotacion", x => x.Id);
                    table.ForeignKey(
                        name: "FK_OpcionesVotacion_Votaciones_VotacionId",
                        column: x => x.VotacionId,
                        principalTable: "Votaciones",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Votos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    VotacionId = table.Column<int>(type: "int", nullable: false),
                    OpcionId = table.Column<int>(type: "int", nullable: false),
                    UsuarioId = table.Column<int>(type: "int", nullable: false),
                    Fecha = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Votos", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Votos_OpcionesVotacion_OpcionId",
                        column: x => x.OpcionId,
                        principalTable: "OpcionesVotacion",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_Votos_Usuarios_UsuarioId",
                        column: x => x.UsuarioId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Votos_Votaciones_VotacionId",
                        column: x => x.VotacionId,
                        principalTable: "Votaciones",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "PlantillasCatalogo",
                columns: new[] { "Id", "Activa", "CostoEstimadoPorPersona", "Descripcion", "Destino", "DuracionDias", "ImagenUrl", "PersonasMax", "PersonasMin", "Titulo" },
                values: new object[,]
                {
                    { 1, true, 4200.00m, "Malecón, Isla de la Piedra, el Faro y mariscos en el Centro Histórico. Costo estimado por persona con hospedaje compartido y transporte local; no incluye vuelos ni autobús. Todos los costos son estimados y pueden variar.", "Mazatlán, Sinaloa", (byte)4, null, (byte)8, (byte)4, "Mazatlán playero con la banda" },
                    { 2, true, 9800.00m, "Tren El Chepe Express, Parque de Aventura Barrancas del Cobre, Lago de Arareko y la Cascada de Cusárare. Costo estimado por persona con tren, hospedaje y entradas. Todos los costos son estimados y pueden variar.", "Creel y Divisadero, Chihuahua", (byte)5, null, (byte)6, (byte)1, "Barrancas del Cobre en El Chepe" },
                    { 3, true, 3500.00m, "Centro Histórico, Bellas Artes, Museo Nacional de Antropología, Chapultepec, Coyoacán y trajineras en Xochimilco. Costo estimado por persona con hospedaje compartido y Metro/Metrobús. Todos los costos son estimados y pueden variar.", "Ciudad de México", (byte)3, null, (byte)8, (byte)2, "CDMX cultural de fin de semana" }
                });

            migrationBuilder.InsertData(
                table: "Usuarios",
                columns: new[] { "Id", "Activo", "AvatarAccesorios", "AvatarAnimal", "Correo", "FechaRegistro", "FotoUrl", "Nombre", "PasswordHash", "ProveedorAuth", "Rol" },
                values: new object[] { 1, true, null, "buho", "admin@gogroup.mx", new DateTime(2026, 11, 16, 0, 0, 0, 0, DateTimeKind.Utc), null, "Administrador GO-GROUP", "$2a$12$xD8tsi4TITbdWmTgfVlDNOGrt68LvbeHrdnr2IuFAmvr6KB9HMYIO", "Local", "Admin" });

            migrationBuilder.InsertData(
                table: "ActividadesPlantilla",
                columns: new[] { "Id", "CostoEstimado", "Dia", "Hora", "PlantillaId", "Titulo" },
                values: new object[,]
                {
                    { 1, 0m, (byte)1, new TimeOnly(18, 0, 0), 1, "Atardecer en el Malecón y Olas Altas" },
                    { 2, 350m, (byte)1, new TimeOnly(20, 30, 0), 1, "Cena de mariscos en el Centro Histórico" },
                    { 3, 400m, (byte)2, new TimeOnly(10, 0, 0), 1, "Lancha a la Isla de la Piedra y día de playa" },
                    { 4, 120m, (byte)2, new TimeOnly(19, 0, 0), 1, "Paseo en pulmonía por la Zona Dorada" },
                    { 5, 50m, (byte)3, new TimeOnly(7, 0, 0), 1, "Subida al Faro de Mazatlán" },
                    { 6, 200m, (byte)3, new TimeOnly(13, 0, 0), 1, "Aguachile en el Mercado Pino Suárez" },
                    { 7, 350m, (byte)4, new TimeOnly(11, 0, 0), 1, "Acuario Mar de Cortés" },
                    { 8, 3800m, (byte)1, new TimeOnly(6, 0, 0), 2, "Tren El Chepe Express de Los Mochis a Divisadero" },
                    { 9, 450m, (byte)2, new TimeOnly(9, 0, 0), 2, "Teleférico del Parque de Aventura Barrancas del Cobre" },
                    { 10, 1300m, (byte)2, new TimeOnly(11, 0, 0), 2, "Tirolesa ZipRider sobre las barrancas" },
                    { 11, 100m, (byte)3, new TimeOnly(10, 0, 0), 2, "Lago de Arareko y Valle de los Hongos" },
                    { 12, 80m, (byte)4, new TimeOnly(9, 30, 0), 2, "Caminata a la Cascada de Cusárare" },
                    { 13, 300m, (byte)5, new TimeOnly(12, 0, 0), 2, "Artesanías rarámuri en Creel y regreso" },
                    { 14, 100m, (byte)1, new TimeOnly(10, 0, 0), 3, "Zócalo, Catedral y Museo del Templo Mayor" },
                    { 15, 250m, (byte)1, new TimeOnly(17, 0, 0), 3, "Palacio de Bellas Artes y Torre Latinoamericana" },
                    { 16, 100m, (byte)2, new TimeOnly(10, 0, 0), 3, "Museo Nacional de Antropología" },
                    { 17, 100m, (byte)2, new TimeOnly(14, 0, 0), 3, "Castillo de Chapultepec" },
                    { 18, 250m, (byte)3, new TimeOnly(10, 0, 0), 3, "Trajinera en Xochimilco (costo compartido)" },
                    { 19, 320m, (byte)3, new TimeOnly(15, 0, 0), 3, "Coyoacán y Museo Frida Kahlo" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_Actividades_CreadoPorId",
                table: "Actividades",
                column: "CreadoPorId");

            migrationBuilder.CreateIndex(
                name: "IX_Actividades_ViajeId",
                table: "Actividades",
                column: "ViajeId");

            migrationBuilder.CreateIndex(
                name: "IX_ActividadesPlantilla_PlantillaId",
                table: "ActividadesPlantilla",
                column: "PlantillaId");

            migrationBuilder.CreateIndex(
                name: "IX_Aportaciones_UsuarioId",
                table: "Aportaciones",
                column: "UsuarioId");

            migrationBuilder.CreateIndex(
                name: "IX_Aportaciones_ViajeId",
                table: "Aportaciones",
                column: "ViajeId");

            migrationBuilder.CreateIndex(
                name: "IX_ConfirmacionesPase_UsuarioId",
                table: "ConfirmacionesPase",
                column: "UsuarioId");

            migrationBuilder.CreateIndex(
                name: "IX_GastoParticipantes_UsuarioId",
                table: "GastoParticipantes",
                column: "UsuarioId");

            migrationBuilder.CreateIndex(
                name: "IX_Gastos_PagadoPorId",
                table: "Gastos",
                column: "PagadoPorId");

            migrationBuilder.CreateIndex(
                name: "IX_Gastos_ViajeId",
                table: "Gastos",
                column: "ViajeId");

            migrationBuilder.CreateIndex(
                name: "IX_Liquidaciones_AUsuarioId",
                table: "Liquidaciones",
                column: "AUsuarioId");

            migrationBuilder.CreateIndex(
                name: "IX_Liquidaciones_DeUsuarioId",
                table: "Liquidaciones",
                column: "DeUsuarioId");

            migrationBuilder.CreateIndex(
                name: "IX_Liquidaciones_ViajeId",
                table: "Liquidaciones",
                column: "ViajeId");

            migrationBuilder.CreateIndex(
                name: "IX_MiembrosViaje_UsuarioId",
                table: "MiembrosViaje",
                column: "UsuarioId");

            migrationBuilder.CreateIndex(
                name: "IX_MiembrosViaje_ViajeId_UsuarioId",
                table: "MiembrosViaje",
                columns: new[] { "ViajeId", "UsuarioId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Notas_ActividadId",
                table: "Notas",
                column: "ActividadId");

            migrationBuilder.CreateIndex(
                name: "IX_Notas_UsuarioId",
                table: "Notas",
                column: "UsuarioId");

            migrationBuilder.CreateIndex(
                name: "IX_Notas_ViajeId",
                table: "Notas",
                column: "ViajeId");

            migrationBuilder.CreateIndex(
                name: "IX_OpcionesVotacion_VotacionId",
                table: "OpcionesVotacion",
                column: "VotacionId");

            migrationBuilder.CreateIndex(
                name: "IX_PasesLista_CreadoPorId",
                table: "PasesLista",
                column: "CreadoPorId");

            migrationBuilder.CreateIndex(
                name: "IX_PasesLista_ViajeId",
                table: "PasesLista",
                column: "ViajeId");

            migrationBuilder.CreateIndex(
                name: "IX_Usuarios_Correo",
                table: "Usuarios",
                column: "Correo",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Viajes_CodigoInvitacion",
                table: "Viajes",
                column: "CodigoInvitacion",
                unique: true,
                filter: "[CodigoInvitacion] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Viajes_CreadoPorId",
                table: "Viajes",
                column: "CreadoPorId");

            migrationBuilder.CreateIndex(
                name: "IX_Viajes_PlantillaId",
                table: "Viajes",
                column: "PlantillaId");

            migrationBuilder.CreateIndex(
                name: "IX_Votaciones_CreadaPorId",
                table: "Votaciones",
                column: "CreadaPorId");

            migrationBuilder.CreateIndex(
                name: "IX_Votaciones_ViajeId",
                table: "Votaciones",
                column: "ViajeId");

            migrationBuilder.CreateIndex(
                name: "IX_Votos_OpcionId",
                table: "Votos",
                column: "OpcionId");

            migrationBuilder.CreateIndex(
                name: "IX_Votos_UsuarioId",
                table: "Votos",
                column: "UsuarioId");

            migrationBuilder.CreateIndex(
                name: "IX_Votos_VotacionId_UsuarioId",
                table: "Votos",
                columns: new[] { "VotacionId", "UsuarioId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ActividadesPlantilla");

            migrationBuilder.DropTable(
                name: "Aportaciones");

            migrationBuilder.DropTable(
                name: "ConfirmacionesPase");

            migrationBuilder.DropTable(
                name: "GastoParticipantes");

            migrationBuilder.DropTable(
                name: "Liquidaciones");

            migrationBuilder.DropTable(
                name: "MiembrosViaje");

            migrationBuilder.DropTable(
                name: "Notas");

            migrationBuilder.DropTable(
                name: "Votos");

            migrationBuilder.DropTable(
                name: "PasesLista");

            migrationBuilder.DropTable(
                name: "Gastos");

            migrationBuilder.DropTable(
                name: "Actividades");

            migrationBuilder.DropTable(
                name: "OpcionesVotacion");

            migrationBuilder.DropTable(
                name: "Votaciones");

            migrationBuilder.DropTable(
                name: "Viajes");

            migrationBuilder.DropTable(
                name: "PlantillasCatalogo");

            migrationBuilder.DropTable(
                name: "Usuarios");
        }
    }
}
