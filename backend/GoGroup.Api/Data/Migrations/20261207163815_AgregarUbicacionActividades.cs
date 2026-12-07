using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GoGroup.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AgregarUbicacionActividades : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "Latitud",
                table: "Actividades",
                type: "decimal(9,6)",
                precision: 9,
                scale: 6,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "Longitud",
                table: "Actividades",
                type: "decimal(9,6)",
                precision: 9,
                scale: 6,
                nullable: true);

            migrationBuilder.AddCheckConstraint(
                name: "CK_Actividades_Coordenadas",
                table: "Actividades",
                sql: "([Latitud] IS NULL AND [Longitud] IS NULL) OR ([Latitud] BETWEEN -90 AND 90 AND [Longitud] BETWEEN -180 AND 180)");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Actividades_Coordenadas",
                table: "Actividades");

            migrationBuilder.DropColumn(
                name: "Latitud",
                table: "Actividades");

            migrationBuilder.DropColumn(
                name: "Longitud",
                table: "Actividades");
        }
    }
}
