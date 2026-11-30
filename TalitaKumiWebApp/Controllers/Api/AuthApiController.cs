using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TalitaKumiWebApp.DTOs;
using TalitaKumiWebApp.Services;

namespace TalitaKumiWebApp.Controllers.Api;

[ApiController]
[Route("api/auth")]
public class AuthApiController : ControllerBase
{
    private readonly IAdminAuthService _authService;
    private readonly IJwtTokenService _jwtService;

    public AuthApiController(IAdminAuthService authService, IJwtTokenService jwtService)
    {
        _authService = authService;
        _jwtService = jwtService;
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<LoginResponseDto>> Login([FromBody] LoginRequestDto req)
    {
        if (req == null || string.IsNullOrWhiteSpace(req.Username) || string.IsNullOrWhiteSpace(req.Password))
        {
            return BadRequest(new LoginResponseDto
            {
                Success = false,
                Message = "Usuario y contraseña requeridos."
            });
        }

        var esValido = await _authService.ValidateCredentialsAsync(req.Username, req.Password);
        if (!esValido)
        {
            return Unauthorized(new LoginResponseDto
            {
                Success = false,
                Message = "Credenciales incorrectas. Verifica tu usuario y contraseña."
            });
        }

        var usuario = await _authService.GetByUsernameAsync(req.Username);
        var nombreDisplay = usuario?.NombreCompleto ?? req.Username;
        var token = _jwtService.GenerateToken(usuario?.Username ?? req.Username, nombreDisplay, out var expiresAt);

        return Ok(new LoginResponseDto
        {
            Success = true,
            Message = "Inicio de sesión exitoso.",
            Token = token,
            ExpiresAt = expiresAt,
            User = new UsuarioDto
            {
                Username = usuario?.Username ?? req.Username,
                NombreCompleto = nombreDisplay
            }
        });
    }

    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme)]
    [HttpGet("perfil")]
    public async Task<ActionResult<PerfilResponseDto>> Perfil()
    {
        var currentUsername = User.FindFirst(ClaimTypes.Name)?.Value;
        if (string.IsNullOrWhiteSpace(currentUsername))
        {
            return Unauthorized(new PerfilResponseDto
            {
                Success = false,
                Message = "Token de autenticación no válido."
            });
        }

        var usuario = await _authService.GetByUsernameAsync(currentUsername);
        if (usuario == null)
        {
            return NotFound(new PerfilResponseDto
            {
                Success = false,
                Message = "Usuario no encontrado."
            });
        }

        return Ok(new PerfilResponseDto
        {
            Success = true,
            Username = usuario.Username,
            NombreCompleto = usuario.NombreCompleto,
            UltimoAcceso = usuario.UltimoAcceso?.ToLocalTime().ToString("dd/MM/yyyy HH:mm") ?? "Primer acceso"
        });
    }

    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme)]
    [HttpPost("actualizar-perfil")]
    public async Task<ActionResult<ActualizarPerfilApiResponseDto>> ActualizarPerfil([FromBody] ActualizarPerfilApiRequestDto req)
    {
        if (req == null)
        {
            return BadRequest(new ActualizarPerfilApiResponseDto
            {
                Success = false,
                Message = "Datos de actualización inválidos."
            });
        }

        var currentUsername = User.FindFirst(ClaimTypes.Name)?.Value;
        if (string.IsNullOrWhiteSpace(currentUsername))
        {
            return Unauthorized(new ActualizarPerfilApiResponseDto
            {
                Success = false,
                Message = "Token de autenticación no válido."
            });
        }

        if (!string.IsNullOrWhiteSpace(req.NuevoPassword) && req.NuevoPassword != req.ConfirmarPassword)
        {
            return BadRequest(new ActualizarPerfilApiResponseDto
            {
                Success = false,
                Message = "La nueva contraseña y su confirmación no coinciden."
            });
        }

        var (success, message, finalUsername) = await _authService.ActualizarPerfilAsync(
            currentUsername,
            req.NuevoUsername ?? currentUsername,
            req.NombreCompleto ?? string.Empty,
            req.PasswordActual,
            req.NuevoPassword);

        if (!success)
        {
            return BadRequest(new ActualizarPerfilApiResponseDto
            {
                Success = false,
                Message = message
            });
        }

        var updatedUsername = finalUsername ?? req.NuevoUsername?.Trim() ?? currentUsername;
        var token = _jwtService.GenerateToken(updatedUsername, req.NombreCompleto!.Trim(), out _);

        return Ok(new ActualizarPerfilApiResponseDto
        {
            Success = true,
            Message = message,
            Token = token,
            User = new UsuarioDto
            {
                Username = updatedUsername,
                NombreCompleto = req.NombreCompleto!.Trim()
            }
        });
    }

    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme)]
    [HttpPost("logout")]
    public IActionResult Logout()
    {
        return Ok(new { success = true, message = "Sesión cerrada correctamente." });
    }
}
