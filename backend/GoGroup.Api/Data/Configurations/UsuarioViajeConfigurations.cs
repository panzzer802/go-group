using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using static GoGroup.Api.Data.Configurations.ConfigExtensions;

namespace GoGroup.Api.Data.Configurations;

public class UsuarioConfiguration : IEntityTypeConfiguration<Usuario>
{
    public void Configure(EntityTypeBuilder<Usuario> b)
    {
        b.ToTable("Usuarios", t =>
        {
            t.HasCheckConstraint("CK_Usuarios_ProveedorAuth", $"[ProveedorAuth] IN {ValoresSql<ProveedorAuth>()}");
            t.HasCheckConstraint("CK_Usuarios_Rol", $"[Rol] IN {ValoresSql<RolGlobal>()}");
        });
        b.HasKey(u => u.Id);
        b.Property(u => u.Nombre).HasMaxLength(80).IsRequired();
        b.Property(u => u.Correo).HasMaxLength(150).IsRequired();
        b.HasIndex(u => u.Correo).IsUnique();
        b.Property(u => u.PasswordHash).HasMaxLength(100);
        b.Property(u => u.ProveedorAuth).EsEnumTexto(10).IsRequired();
        b.Property(u => u.FotoUrl).HasMaxLength(300);
        b.Property(u => u.AvatarAnimal).HasMaxLength(30).IsUnicode(false);
        b.Property(u => u.AvatarAccesorios).HasMaxLength(200);
        // ValueGeneratedNever: EF siempre envía el valor (si no, un "false" o "Usuario"
        // se confundiría con "sin asignar" y se aplicaría el DEFAULT de la BD).
        b.Property(u => u.Rol).EsEnumTexto(15).HasDefaultValue(RolGlobal.Usuario).ValueGeneratedNever();
        b.Property(u => u.Activo).HasDefaultValue(true).ValueGeneratedNever();
        b.Property(u => u.FechaRegistro).EsFechaUtcPorDefecto();
    }
}

public class ViajeConfiguration : IEntityTypeConfiguration<Viaje>
{
    public void Configure(EntityTypeBuilder<Viaje> b)
    {
        b.ToTable("Viajes", t =>
        {
            t.HasCheckConstraint("CK_Viajes_Tipo", $"[Tipo] IN {ValoresSql<TipoViaje>()}");
            t.HasCheckConstraint("CK_Viajes_Fechas", "[FechaFin] >= [FechaInicio]");
            t.HasCheckConstraint("CK_Viajes_Presupuesto", "[PresupuestoPorPersona] >= 0");
            t.HasCheckConstraint("CK_Viajes_NumeroPersonas", "[NumeroPersonas] BETWEEN 1 AND 8");
        });
        b.HasKey(v => v.Id);
        b.Property(v => v.Nombre).HasMaxLength(80).IsRequired();
        b.Property(v => v.Destino).HasMaxLength(120).IsRequired();
        b.Property(v => v.Tipo).EsEnumTexto(10).IsRequired();
        b.Property(v => v.FechaInicio).HasColumnType("date");
        b.Property(v => v.FechaFin).HasColumnType("date");
        b.Property(v => v.PresupuestoPorPersona).EsDinero();
        b.Property(v => v.NumeroPersonas).HasColumnType("tinyint").HasDefaultValue((byte)1).ValueGeneratedNever();
        b.Property(v => v.CodigoInvitacion).HasColumnType("char(6)").IsFixedLength().HasMaxLength(6).IsUnicode(false);
        // UNIQUE con índice filtrado: varios viajes individuales pueden tener código NULL.
        b.HasIndex(v => v.CodigoInvitacion).IsUnique().HasFilter("[CodigoInvitacion] IS NOT NULL");
        b.Property(v => v.FechaCreacion).EsFechaUtcPorDefecto();

        b.HasOne(v => v.Plantilla).WithMany(p => p.Viajes).HasForeignKey(v => v.PlantillaId).OnDelete(DeleteBehavior.SetNull);
        b.HasOne(v => v.CreadoPor).WithMany().HasForeignKey(v => v.CreadoPorId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class MiembroViajeConfiguration : IEntityTypeConfiguration<MiembroViaje>
{
    public void Configure(EntityTypeBuilder<MiembroViaje> b)
    {
        b.ToTable("MiembrosViaje", t =>
            t.HasCheckConstraint("CK_MiembrosViaje_RolEnViaje", $"[RolEnViaje] IN {ValoresSql<RolEnViaje>()}"));
        b.HasKey(m => m.Id);
        b.Property(m => m.RolEnViaje).EsEnumTexto(15).IsRequired();
        b.Property(m => m.Confirmado).HasDefaultValue(false).ValueGeneratedNever();
        b.Property(m => m.FechaUnion).EsFechaUtcPorDefecto();
        // Un usuario no puede estar dos veces en el mismo viaje.
        b.HasIndex(m => new { m.ViajeId, m.UsuarioId }).IsUnique();

        b.HasOne(m => m.Viaje).WithMany(v => v.Miembros).HasForeignKey(m => m.ViajeId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(m => m.Usuario).WithMany(u => u.Membresias).HasForeignKey(m => m.UsuarioId).OnDelete(DeleteBehavior.Restrict);
    }
}
