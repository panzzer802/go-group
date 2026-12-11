using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GoGroup.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AgregarUsosIA : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "UsosIA",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UsuarioId = table.Column<int>(type: "int", nullable: false),
                    Funcion = table.Column<string>(type: "varchar(20)", unicode: false, maxLength: 20, nullable: false),
                    Fecha = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "SYSUTCDATETIME()"),
                    Modelo = table.Column<string>(type: "varchar(60)", unicode: false, maxLength: 60, nullable: false),
                    TokensEntrada = table.Column<int>(type: "int", nullable: false),
                    TokensSalida = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UsosIA", x => x.Id);
                    table.CheckConstraint("CK_UsosIA_Funcion", "[Funcion] IN ('Itinerario','Asistente')");
                    table.CheckConstraint("CK_UsosIA_Tokens", "[TokensEntrada] >= 0 AND [TokensSalida] >= 0");
                    table.ForeignKey(
                        name: "FK_UsosIA_Usuarios_UsuarioId",
                        column: x => x.UsuarioId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_UsosIA_UsuarioId_Funcion_Fecha",
                table: "UsosIA",
                columns: new[] { "UsuarioId", "Funcion", "Fecha" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "UsosIA");
        }
    }
}
