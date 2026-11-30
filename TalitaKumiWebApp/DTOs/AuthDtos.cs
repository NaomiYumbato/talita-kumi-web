using System.ComponentModel.DataAnnotations;

namespace TalitaKumiWebApp.DTOs;

public class LoginRequestDto
{
    private string _username = string.Empty;

    [Required(ErrorMessage = "El nombre de usuario es obligatorio.")]
    public string Username
    {
        get => !string.IsNullOrWhiteSpace(_username) ? _username : (Usuario ?? string.Empty);
        set => _username = value;
    }

    public string? Usuario
    {
        get => _username;
        set { if (string.IsNullOrWhiteSpace(_username) && !string.IsNullOrWhiteSpace(value)) _username = value; }
    }

    [Required(ErrorMessage = "La contraseña es obligatoria.")]
    public string Password { get; set; } = string.Empty;
}

public class UsuarioDto
{
    public string Username { get; set; } = string.Empty;
    public string NombreCompleto { get; set; } = string.Empty;
}

public class LoginResponseDto
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public string? Token { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public UsuarioDto? User { get; set; }

    // Compatibilidad directa con clientes SPA (Angular)
    public string? Usuario => User?.Username;
    public string? Username => User?.Username;
    public string? NombreCompleto => User?.NombreCompleto;
    public string? Mensaje => Message;
}

public class PerfilResponseDto
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string Usuario => Username;
    public string NombreCompleto { get; set; } = string.Empty;
    public string UltimoAcceso { get; set; } = string.Empty;
}

public class ActualizarPerfilApiRequestDto
{
    private string _nuevoUsername = string.Empty;

    [Required(ErrorMessage = "El usuario de acceso es requerido.")]
    [MaxLength(50)]
    public string NuevoUsername
    {
        get => !string.IsNullOrWhiteSpace(_nuevoUsername) ? _nuevoUsername : (NuevoUsuario ?? string.Empty);
        set => _nuevoUsername = value;
    }

    public string? NuevoUsuario
    {
        get => _nuevoUsername;
        set { if (string.IsNullOrWhiteSpace(_nuevoUsername) && !string.IsNullOrWhiteSpace(value)) _nuevoUsername = value; }
    }

    [Required(ErrorMessage = "El nombre completo es requerido.")]
    [MaxLength(100)]
    public string NombreCompleto { get; set; } = string.Empty;

    public string? PasswordActual { get; set; }

    [MinLength(6, ErrorMessage = "La nueva contraseña debe tener al menos 6 caracteres.")]
    public string? NuevoPassword { get; set; }

    public string? ConfirmarPassword { get; set; }
}

public class ActualizarPerfilApiResponseDto
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public string? Token { get; set; }
    public UsuarioDto? User { get; set; }
    public string? Usuario => User?.Username;
    public string? NombreCompleto => User?.NombreCompleto;
    public string? Mensaje => Message;
}
