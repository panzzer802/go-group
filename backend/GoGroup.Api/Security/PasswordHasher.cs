namespace GoGroup.Api.Security;

public interface IPasswordHasher
{
    string Hash(string password);
    bool Verificar(string password, string hash);
}

/// <summary>
/// Cifrado de contraseñas con BCrypt, factor de costo 12 (RNF-02). BCrypt incluye una sal
/// aleatoria por usuario dentro del propio hash ($2a$12$&lt;sal&gt;&lt;hash&gt;).
/// </summary>
public sealed class PasswordHasher : IPasswordHasher
{
    public const int Costo = 12;

    public string Hash(string password) => BCrypt.Net.BCrypt.HashPassword(password, Costo);

    public bool Verificar(string password, string hash)
    {
        try
        {
            return BCrypt.Net.BCrypt.Verify(password, hash);
        }
        catch (BCrypt.Net.SaltParseException)
        {
            return false;
        }
    }
}
