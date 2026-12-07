using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GoGroup.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AgregarEquipaje : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ArticulosEquipaje",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ViajeId = table.Column<int>(type: "int", nullable: false),
                    Nombre = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    AsignadoAId = table.Column<int>(type: "int", nullable: true),
                    Empacado = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    CreadoPorId = table.Column<int>(type: "int", nullable: false),
                    FechaCreacion = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "SYSUTCDATETIME()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ArticulosEquipaje", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ArticulosEquipaje_Usuarios_AsignadoAId",
                        column: x => x.AsignadoAId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ArticulosEquipaje_Usuarios_CreadoPorId",
                        column: x => x.CreadoPorId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ArticulosEquipaje_Viajes_ViajeId",
                        column: x => x.ViajeId,
                        principalTable: "Viajes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ArticulosEquipaje_AsignadoAId",
                table: "ArticulosEquipaje",
                column: "AsignadoAId");

            migrationBuilder.CreateIndex(
                name: "IX_ArticulosEquipaje_CreadoPorId",
                table: "ArticulosEquipaje",
                column: "CreadoPorId");

            migrationBuilder.CreateIndex(
                name: "IX_ArticulosEquipaje_ViajeId",
                table: "ArticulosEquipaje",
                column: "ViajeId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ArticulosEquipaje");
        }
    }
}
