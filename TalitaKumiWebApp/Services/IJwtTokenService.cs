namespace TalitaKumiWebApp.Services;

public interface IJwtTokenService
{
    string GenerateToken(string username, string nombreCompleto, out DateTime expiresAt);
}
