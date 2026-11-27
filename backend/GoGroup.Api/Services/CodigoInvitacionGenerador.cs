using System.Security.Cryptography;
using GoGroup.Api.Services.Interfaces;

namespace GoGroup.Api.Services;

/// <summary>
/// Genera códigos de invitación de 6 caracteres sin caracteres ambiguos
/// (sin 0/O ni 1/I) usando un generador criptográficamente seguro.
/// </summary>
public sealed class CodigoInvitacionGenerador : ICodigoInvitacionGenerador
{
    public const string Alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    public const int Longitud = 6;

    public string Generar() => RandomNumberGenerator.GetString(Alfabeto, Longitud);

    /// <summary>¿El texto tiene el formato de un código (6 caracteres del alfabeto permitido)?</summary>
    public static bool TieneFormatoValido(string codigo) =>
        codigo.Length == Longitud && codigo.All(c => Alfabeto.Contains(c));
}
