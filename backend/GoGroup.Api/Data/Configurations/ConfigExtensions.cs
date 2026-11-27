using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace GoGroup.Api.Data.Configurations;

/// <summary>Atajos de Fluent API que se repiten en varias tablas.</summary>
internal static class ConfigExtensions
{
    public const string AhoraUtc = "SYSUTCDATETIME()";

    /// <summary>DECIMAL(10,2) para dinero (RNF-08: nada de punto flotante).</summary>
    public static PropertyBuilder<T> EsDinero<T>(this PropertyBuilder<T> p) => p.HasPrecision(10, 2);

    /// <summary>Enum guardado como VARCHAR(n) (texto no Unicode).</summary>
    public static PropertyBuilder<T> EsEnumTexto<T>(this PropertyBuilder<T> p, int largo) =>
        p.HasConversion<string>().HasMaxLength(largo).IsUnicode(false);

    /// <summary>DATETIME2 con DEFAULT SYSUTCDATETIME().</summary>
    public static PropertyBuilder<DateTime> EsFechaUtcPorDefecto(this PropertyBuilder<DateTime> p) =>
        p.HasColumnType("datetime2").HasDefaultValueSql(AhoraUtc);

    /// <summary>Lista SQL de los valores de un enum: ('A','B','C').</summary>
    public static string ValoresSql<TEnum>() where TEnum : struct, Enum =>
        "(" + string.Join(",", Enum.GetNames<TEnum>().Select(n => $"'{n}'")) + ")";
}
