using GoGroup.Api.Models.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace GoGroup.Api.Data.Configurations;

public class ActividadConfiguration : IEntityTypeConfiguration<Actividad>
{
    public void Configure(EntityTypeBuilder<Actividad> b)
    {
        b.ToTable("Actividades", t =>
        {
            t.HasCheckConstraint("CK_Actividades_CostoEstimado", "[CostoEstimado] >= 0");
            t.HasCheckConstraint("CK_Actividades_Coordenadas",
                "([Latitud] IS NULL AND [Longitud] IS NULL) OR ([Latitud] BETWEEN -90 AND 90 AND [Longitud] BETWEEN -180 AND 180)");
        });
        b.HasKey(a => a.Id);
        b.Property(a => a.Titulo).HasMaxLength(100).IsRequired();
        b.Property(a => a.Descripcion).HasMaxLength(500);
        b.Property(a => a.Fecha).HasColumnType("date");
        b.Property(a => a.HoraInicio).HasColumnType("time");
        b.Property(a => a.Lugar).HasMaxLength(150);
        b.Property(a => a.CostoEstimado).EsDinero();
        // 6 decimales ≈ 11 cm: de sobra para un punto en el mapa.
        b.Property(a => a.Latitud).HasPrecision(9, 6);
        b.Property(a => a.Longitud).HasPrecision(9, 6);

        b.HasOne(a => a.Viaje).WithMany(v => v.Actividades).HasForeignKey(a => a.ViajeId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(a => a.CreadoPor).WithMany().HasForeignKey(a => a.CreadoPorId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class NotaConfiguration : IEntityTypeConfiguration<Nota>
{
    public void Configure(EntityTypeBuilder<Nota> b)
    {
        b.ToTable("Notas", t =>
            t.HasCheckConstraint("CK_Notas_DiaOActividad", "[ActividadId] IS NOT NULL OR [Fecha] IS NOT NULL"));
        b.HasKey(n => n.Id);
        b.Property(n => n.Fecha).HasColumnType("date");
        b.Property(n => n.Contenido).HasMaxLength(500).IsRequired();
        b.Property(n => n.FechaCreacion).EsFechaUtcPorDefecto();

        b.HasOne(n => n.Viaje).WithMany(v => v.Notas).HasForeignKey(n => n.ViajeId).OnDelete(DeleteBehavior.Cascade);
        // SQL Server no permite dos caminos de cascada hacia Notas (Viaje→Notas y Viaje→Actividades→Notas).
        // En la BD queda NO ACTION y EF borra las notas de la actividad en memoria (ClientCascade).
        b.HasOne(n => n.Actividad).WithMany(a => a.Notas).HasForeignKey(n => n.ActividadId).OnDelete(DeleteBehavior.ClientCascade);
        b.HasOne(n => n.Usuario).WithMany().HasForeignKey(n => n.UsuarioId).OnDelete(DeleteBehavior.Restrict);
    }
}
