using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using static GoGroup.Api.Data.Configurations.ConfigExtensions;

namespace GoGroup.Api.Data.Configurations;

public class GastoConfiguration : IEntityTypeConfiguration<Gasto>
{
    public void Configure(EntityTypeBuilder<Gasto> b)
    {
        b.ToTable("Gastos", t =>
        {
            t.HasCheckConstraint("CK_Gastos_Monto", "[Monto] > 0");
            t.HasCheckConstraint("CK_Gastos_Categoria", $"[Categoria] IN {ValoresSql<CategoriaGasto>()}");
        });
        b.HasKey(g => g.Id);
        b.Property(g => g.Concepto).HasMaxLength(100).IsRequired();
        b.Property(g => g.Monto).EsDinero();
        b.Property(g => g.Categoria).EsEnumTexto(20).IsRequired();
        b.Property(g => g.Fecha).HasColumnType("datetime2");

        b.HasOne(g => g.Viaje).WithMany(v => v.Gastos).HasForeignKey(g => g.ViajeId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(g => g.PagadoPor).WithMany().HasForeignKey(g => g.PagadoPorId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class GastoParticipanteConfiguration : IEntityTypeConfiguration<GastoParticipante>
{
    public void Configure(EntityTypeBuilder<GastoParticipante> b)
    {
        b.ToTable("GastoParticipantes", t => t.HasCheckConstraint("CK_GastoParticipantes_MontoAsignado", "[MontoAsignado] >= 0"));
        b.HasKey(gp => new { gp.GastoId, gp.UsuarioId }); // llave compuesta
        b.Property(gp => gp.MontoAsignado).EsDinero();

        b.HasOne(gp => gp.Gasto).WithMany(g => g.Participantes).HasForeignKey(gp => gp.GastoId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(gp => gp.Usuario).WithMany().HasForeignKey(gp => gp.UsuarioId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class LiquidacionConfiguration : IEntityTypeConfiguration<Liquidacion>
{
    public void Configure(EntityTypeBuilder<Liquidacion> b)
    {
        b.ToTable("Liquidaciones", t =>
        {
            t.HasCheckConstraint("CK_Liquidaciones_Monto", "[Monto] > 0");
            t.HasCheckConstraint("CK_Liquidaciones_Usuarios", "[AUsuarioId] <> [DeUsuarioId]");
        });
        b.HasKey(l => l.Id);
        b.Property(l => l.Monto).EsDinero();
        b.Property(l => l.Fecha).HasColumnType("datetime2");

        b.HasOne(l => l.Viaje).WithMany(v => v.Liquidaciones).HasForeignKey(l => l.ViajeId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(l => l.DeUsuario).WithMany().HasForeignKey(l => l.DeUsuarioId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(l => l.AUsuario).WithMany().HasForeignKey(l => l.AUsuarioId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class AportacionConfiguration : IEntityTypeConfiguration<Aportacion>
{
    public void Configure(EntityTypeBuilder<Aportacion> b)
    {
        b.ToTable("Aportaciones", t =>
        {
            t.HasCheckConstraint("CK_Aportaciones_Monto", "[Monto] > 0");
            t.HasCheckConstraint("CK_Aportaciones_Estado", $"[Estado] IN {ValoresSql<EstadoAportacion>()}");
        });
        b.HasKey(a => a.Id);
        b.Property(a => a.Monto).EsDinero();
        b.Property(a => a.ComprobanteUrl).HasMaxLength(300);
        b.Property(a => a.Estado).EsEnumTexto(12).HasDefaultValue(EstadoAportacion.Pendiente).ValueGeneratedNever();
        b.Property(a => a.Fecha).HasColumnType("datetime2");

        b.HasOne(a => a.Viaje).WithMany(v => v.Aportaciones).HasForeignKey(a => a.ViajeId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(a => a.Usuario).WithMany().HasForeignKey(a => a.UsuarioId).OnDelete(DeleteBehavior.Restrict);
    }
}
