using GoGroup.Api.Models.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace GoGroup.Api.Data.Configurations;

public class TokenPushConfiguration : IEntityTypeConfiguration<TokenPush>
{
    public void Configure(EntityTypeBuilder<TokenPush> b)
    {
        b.ToTable("TokensPush");
        b.HasKey(t => t.Id);
        b.Property(t => t.Token).HasMaxLength(200).IsUnicode(false).IsRequired();
        b.Property(t => t.FechaActualizacion).EsFechaUtcPorDefecto();
        // Un token pertenece a un solo usuario a la vez.
        b.HasIndex(t => t.Token).IsUnique();
        b.HasIndex(t => t.UsuarioId);

        b.HasOne(t => t.Usuario).WithMany().HasForeignKey(t => t.UsuarioId).OnDelete(DeleteBehavior.Cascade);
    }
}
