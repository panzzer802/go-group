using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using static GoGroup.Api.Data.Configurations.ConfigExtensions;

namespace GoGroup.Api.Data.Configurations;

public class UsoIAConfiguration : IEntityTypeConfiguration<UsoIA>
{
    public void Configure(EntityTypeBuilder<UsoIA> b)
    {
        b.ToTable("UsosIA", t =>
        {
            t.HasCheckConstraint("CK_UsosIA_Funcion", $"[Funcion] IN {ValoresSql<FuncionIA>()}");
            t.HasCheckConstraint("CK_UsosIA_Tokens", "[TokensEntrada] >= 0 AND [TokensSalida] >= 0");
        });
        b.HasKey(u => u.Id);
        b.Property(u => u.Funcion).EsEnumTexto(20).IsRequired();
        b.Property(u => u.Fecha).EsFechaUtcPorDefecto();
        b.Property(u => u.Modelo).HasMaxLength(60).IsUnicode(false).IsRequired();
        // Para contar los usos del día de un usuario sin recorrer la tabla.
        b.HasIndex(u => new { u.UsuarioId, u.Funcion, u.Fecha });

        b.HasOne(u => u.Usuario).WithMany().HasForeignKey(u => u.UsuarioId).OnDelete(DeleteBehavior.Cascade);
    }
}
