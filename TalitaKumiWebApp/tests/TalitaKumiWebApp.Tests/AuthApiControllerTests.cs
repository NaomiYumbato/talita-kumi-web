using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using TalitaKumiWebApp.Controllers.Api;
using TalitaKumiWebApp.Data;
using TalitaKumiWebApp.DTOs;
using TalitaKumiWebApp.Services;
using Xunit;

namespace TalitaKumiWebApp.Tests;

public class AuthApiControllerTests
{
    private (AppDbContext context, IAdminAuthService authService, IJwtTokenService jwtService) CrearDependencias()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        var context = new AppDbContext(options);
        var authService = new AdminAuthService(context);

        var inMemoryConfig = new Dictionary<string, string?>
        {
            ["JwtSettings:SecretKey"] = "SuperClaveSecretaDePrueba_ParaUnitTests_2026_Minimo32Caracteres!",
            ["JwtSettings:Issuer"] = "TalitaKumiServerTest",
            ["JwtSettings:Audience"] = "TalitaKumiAngularTest"
        };
        var config = new ConfigurationBuilder().AddInMemoryCollection(inMemoryConfig).Build();
        var jwtService = new JwtTokenService(config);

        return (context, authService, jwtService);
    }

    [Fact]
    public async Task Login_CredencialesCorrectas_RetornaOkConTokenYDatos()
    {
        var (_, authService, jwtService) = CrearDependencias();
        await authService.EnsureDefaultAdminUserAsync("admin_test", "ClaveValida123", "Admin Tester");

        var controller = new AuthApiController(authService, jwtService);
        var req = new LoginRequestDto { Username = "admin_test", Password = "ClaveValida123" };

        var result = await controller.Login(req);

        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var response = Assert.IsType<LoginResponseDto>(okResult.Value);
        Assert.True(response.Success);
        Assert.NotNull(response.Token);
        Assert.Equal("admin_test", response.User?.Username);
        Assert.Equal("Admin Tester", response.User?.NombreCompleto);
    }

    [Fact]
    public async Task Login_CredencialesIncorrectas_RetornaUnauthorized()
    {
        var (_, authService, jwtService) = CrearDependencias();
        await authService.EnsureDefaultAdminUserAsync("admin_test", "ClaveValida123", "Admin Tester");

        var controller = new AuthApiController(authService, jwtService);
        var req = new LoginRequestDto { Username = "admin_test", Password = "PasswordEquivocado" };

        var result = await controller.Login(req);

        var unauthResult = Assert.IsType<UnauthorizedObjectResult>(result.Result);
        var response = Assert.IsType<LoginResponseDto>(unauthResult.Value);
        Assert.False(response.Success);
        Assert.Null(response.Token);
    }

    [Fact]
    public async Task Perfil_ConClaimsValidos_RetornaDatosDeUsuario()
    {
        var (_, authService, jwtService) = CrearDependencias();
        await authService.EnsureDefaultAdminUserAsync("naomi", "ClaveValida123", "Naomi Yumbato");

        var controller = new AuthApiController(authService, jwtService);
        var userClaims = new ClaimsPrincipal(new ClaimsIdentity(new[]
        {
            new Claim(ClaimTypes.Name, "naomi"),
            new Claim(ClaimTypes.Role, "Admin")
        }, "TestAuth"));
        controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = userClaims }
        };

        var result = await controller.Perfil();

        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var response = Assert.IsType<PerfilResponseDto>(okResult.Value);
        Assert.True(response.Success);
        Assert.Equal("naomi", response.Username);
        Assert.Equal("Naomi Yumbato", response.NombreCompleto);
    }

    [Fact]
    public async Task ActualizarPerfil_DatosValidos_ActualizaEnDbYRetornaNuevoToken()
    {
        var (_, authService, jwtService) = CrearDependencias();
        await authService.EnsureDefaultAdminUserAsync("admin_old", "ClaveVieja123", "Nombre Viejo");

        var controller = new AuthApiController(authService, jwtService);
        var userClaims = new ClaimsPrincipal(new ClaimsIdentity(new[]
        {
            new Claim(ClaimTypes.Name, "admin_old"),
            new Claim(ClaimTypes.Role, "Admin")
        }, "TestAuth"));
        controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = userClaims }
        };

        var req = new ActualizarPerfilApiRequestDto
        {
            NuevoUsername = "admin_new",
            NombreCompleto = "Nombre Nuevo Actualizado",
            PasswordActual = "ClaveVieja123",
            NuevoPassword = "NuevaSuperClave456",
            ConfirmarPassword = "NuevaSuperClave456"
        };

        var result = await controller.ActualizarPerfil(req);

        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var response = Assert.IsType<ActualizarPerfilApiResponseDto>(okResult.Value);
        Assert.True(response.Success);
        Assert.NotNull(response.Token);
        Assert.Equal("admin_new", response.User?.Username);
        Assert.Equal("Nombre Nuevo Actualizado", response.User?.NombreCompleto);

        // Validar que en base de datos ya no sirva la clave vieja y sirva la nueva
        Assert.False(await authService.ValidateCredentialsAsync("admin_old", "ClaveVieja123"));
        Assert.True(await authService.ValidateCredentialsAsync("admin_new", "NuevaSuperClave456"));
    }

    [Fact]
    public async Task ActualizarPerfil_PasswordInvalido_RetornaBadRequest()
    {
        var (_, authService, jwtService) = CrearDependencias();
        await authService.EnsureDefaultAdminUserAsync("admin_old", "ClaveVieja123", "Nombre Viejo");

        var controller = new AuthApiController(authService, jwtService);
        var userClaims = new ClaimsPrincipal(new ClaimsIdentity(new[]
        {
            new Claim(ClaimTypes.Name, "admin_old"),
            new Claim(ClaimTypes.Role, "Admin")
        }, "TestAuth"));
        controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = userClaims }
        };

        var req = new ActualizarPerfilApiRequestDto
        {
            NuevoUsername = "admin_old",
            NombreCompleto = "Nombre Viejo",
            PasswordActual = "ClaveEquivocada",
            NuevoPassword = "NuevaClaveValida",
            ConfirmarPassword = "NuevaClaveValida"
        };

        var result = await controller.ActualizarPerfil(req);

        var badRequestResult = Assert.IsType<BadRequestObjectResult>(result.Result);
        var response = Assert.IsType<ActualizarPerfilApiResponseDto>(badRequestResult.Value);
        Assert.False(response.Success);
    }
}
