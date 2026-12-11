using GoGroup.Api.Models.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace GoGroup.Api.Data.Configurations;

public class ArticuloEquipajeConfiguration : IEntityTypeConfiguration<ArticuloEquipaje>
{
    public void Configure(EntityTypeBuilder<ArticuloEquipaje> b)
    {
        b.ToTable("ArticulosEquipaje");
        b.HasKey(a => a.Id);
        b.Property(a => a.Nombre).HasMaxLength(80).IsRequired();
        b.Property(a => a.Empacado).HasDefaultValue(false);
        b.Property(a => a.FechaCreacion).EsFechaUtcPorDefecto();
        b.HasIndex(a => a.ViajeId);

        b.HasOne(a => a.Viaje).WithMany(v => v.Equipaje).HasForeignKey(a => a.ViajeId).OnDelete(DeleteBehavior.Cascade);
        // Sin cascada desde Usuarios (SQL Server no admite varios caminos). Al salir alguien del viaje,
        // MiembroViajeRepository deja sin asignar sus artículos.
        b.HasOne(a => a.AsignadoA).WithMany().HasForeignKey(a => a.AsignadoAId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(a => a.CreadoPor).WithMany().HasForeignKey(a => a.CreadoPorId).OnDelete(DeleteBehavior.Restrict);
    }
}
