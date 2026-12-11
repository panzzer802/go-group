using GoGroup.Api.Models.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace GoGroup.Api.Data.Configurations;

public class VotacionConfiguration : IEntityTypeConfiguration<Votacion>
{
    public void Configure(EntityTypeBuilder<Votacion> b)
    {
        b.ToTable("Votaciones");
        b.HasKey(v => v.Id);
        b.Property(v => v.Pregunta).HasMaxLength(150).IsRequired();
        b.Property(v => v.Abierta).HasDefaultValue(true).ValueGeneratedNever();
        b.Property(v => v.FechaCierre).HasColumnType("datetime2");

        b.HasOne(v => v.Viaje).WithMany(vj => vj.Votaciones).HasForeignKey(v => v.ViajeId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(v => v.CreadaPor).WithMany().HasForeignKey(v => v.CreadaPorId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class OpcionVotacionConfiguration : IEntityTypeConfiguration<OpcionVotacion>
{
    public void Configure(EntityTypeBuilder<OpcionVotacion> b)
    {
        b.ToTable("OpcionesVotacion");
        b.HasKey(o => o.Id);
        b.Property(o => o.Texto).HasMaxLength(100).IsRequired();
        b.HasOne(o => o.Votacion).WithMany(v => v.Opciones).HasForeignKey(o => o.VotacionId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class VotoConfiguration : IEntityTypeConfiguration<Voto>
{
    public void Configure(EntityTypeBuilder<Voto> b)
    {
        b.ToTable("Votos");
        b.HasKey(v => v.Id);
        b.Property(v => v.Fecha).HasColumnType("datetime2");
        // Un voto por persona en cada votación.
        b.HasIndex(v => new { v.VotacionId, v.UsuarioId }).IsUnique();

        b.HasOne(v => v.Votacion).WithMany(vt => vt.Votos).HasForeignKey(v => v.VotacionId).OnDelete(DeleteBehavior.Cascade);
        // Votacion→Opciones→Votos sería un segundo camino de cascada: NO ACTION en la BD.
        b.HasOne(v => v.Opcion).WithMany(o => o.Votos).HasForeignKey(v => v.OpcionId).OnDelete(DeleteBehavior.ClientCascade);
        b.HasOne(v => v.Usuario).WithMany().HasForeignKey(v => v.UsuarioId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class PaseListaConfiguration : IEntityTypeConfiguration<PaseLista>
{
    public void Configure(EntityTypeBuilder<PaseLista> b)
    {
        b.ToTable("PasesLista");
        b.HasKey(p => p.Id);
        b.Property(p => p.Mensaje).HasMaxLength(120).IsRequired().HasDefaultValue("¿Ya están todos?").ValueGeneratedNever();
        b.Property(p => p.FechaHora).HasColumnType("datetime2");

        b.HasOne(p => p.Viaje).WithMany(v => v.PasesLista).HasForeignKey(p => p.ViajeId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(p => p.CreadoPor).WithMany().HasForeignKey(p => p.CreadoPorId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class ConfirmacionPaseConfiguration : IEntityTypeConfiguration<ConfirmacionPase>
{
    public void Configure(EntityTypeBuilder<ConfirmacionPase> b)
    {
        b.ToTable("ConfirmacionesPase");
        b.HasKey(c => new { c.PaseListaId, c.UsuarioId }); // llave compuesta
        b.Property(c => c.FechaHora).HasColumnType("datetime2");

        b.HasOne(c => c.PaseLista).WithMany(p => p.Confirmaciones).HasForeignKey(c => c.PaseListaId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(c => c.Usuario).WithMany().HasForeignKey(c => c.UsuarioId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class PlantillaCatalogoConfiguration : IEntityTypeConfiguration<PlantillaCatalogo>
{
    public void Configure(EntityTypeBuilder<PlantillaCatalogo> b)
    {
        b.ToTable("PlantillasCatalogo", t =>
        {
            t.HasCheckConstraint("CK_PlantillasCatalogo_DuracionDias", "[DuracionDias] BETWEEN 1 AND 30");
            t.HasCheckConstraint("CK_PlantillasCatalogo_PersonasMin", "[PersonasMin] BETWEEN 1 AND 8");
            t.HasCheckConstraint("CK_PlantillasCatalogo_PersonasMax", "[PersonasMax] >= [PersonasMin] AND [PersonasMax] <= 8");
            t.HasCheckConstraint("CK_PlantillasCatalogo_Costo", "[CostoEstimadoPorPersona] >= 0");
        });
        b.HasKey(p => p.Id);
        b.Property(p => p.Titulo).HasMaxLength(100).IsRequired();
        b.Property(p => p.Destino).HasMaxLength(120).IsRequired();
        b.Property(p => p.DuracionDias).HasColumnType("tinyint");
        b.Property(p => p.PersonasMin).HasColumnType("tinyint");
        b.Property(p => p.PersonasMax).HasColumnType("tinyint");
        b.Property(p => p.CostoEstimadoPorPersona).EsDinero();
        b.Property(p => p.Descripcion).HasMaxLength(1000);
        b.Property(p => p.ImagenUrl).HasMaxLength(300);
        b.Property(p => p.Activa).HasDefaultValue(true).ValueGeneratedNever();
        b.Property(p => p.Clima).EsEnumTexto(10);
        b.Property(p => p.Categoria).EsEnumTexto(15);
    }
}

public class ActividadPlantillaConfiguration : IEntityTypeConfiguration<ActividadPlantilla>
{
    public void Configure(EntityTypeBuilder<ActividadPlantilla> b)
    {
        b.ToTable("ActividadesPlantilla", t =>
        {
            t.HasCheckConstraint("CK_ActividadesPlantilla_Dia", "[Dia] >= 1");
            t.HasCheckConstraint("CK_ActividadesPlantilla_CostoEstimado", "[CostoEstimado] >= 0");
        });
        b.HasKey(a => a.Id);
        b.Property(a => a.Dia).HasColumnType("tinyint");
        b.Property(a => a.Hora).HasColumnType("time");
        b.Property(a => a.Titulo).HasMaxLength(100).IsRequired();
        b.Property(a => a.CostoEstimado).EsDinero();

        b.HasOne(a => a.Plantilla).WithMany(p => p.Actividades).HasForeignKey(a => a.PlantillaId).OnDelete(DeleteBehavior.Cascade);
    }
}
