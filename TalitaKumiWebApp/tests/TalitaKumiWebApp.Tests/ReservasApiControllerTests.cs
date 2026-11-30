using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TalitaKumiWebApp.Controllers.Api;
using TalitaKumiWebApp.Data;
using TalitaKumiWebApp.DTOs;
using TalitaKumiWebApp.Models;
using TalitaKumiWebApp.Services;
using Xunit;

namespace TalitaKumiWebApp.Tests;

public class ReservasApiControllerTests
{
    private (AppDbContext context, IReservaService reservaService, INailPricingEngine pricingEngine) CrearDependencias()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        var context = new AppDbContext(options);
        var reservaService = new ReservaService(context);
        var pricingEngine = new NailPricingEngine();

        return (context, reservaService, pricingEngine);
    }

    [Fact]
    public async Task Crear_ReservaValida_PersisteEnBaseDeDatosYRetornaCreated()
    {
        var (context, reservaService, _) = CrearDependencias();
        var controller = new ReservasController(reservaService);

        var req = new CrearReservaApiRequestDto
        {
            Nombre = "Valeria Ramos",
            Telefono = "987654321",
            Servicio = "Kapping Gel",
            Fecha = DateOnly.FromDateTime(DateTime.Today.AddDays(1)),
            Horario = "Mañana (10:00 - 13:00)",
            PrecioEstimado = 65.00m
        };

        var result = await controller.Crear(req);

        var createdResult = Assert.IsType<CreatedAtActionResult>(result.Result);
        var dto = Assert.IsType<ReservaItemDto>(createdResult.Value);
        Assert.Equal("Valeria Ramos", dto.Nombre);
        Assert.Equal("Pendiente", dto.Estado);
        Assert.Equal("Mañana", dto.Turno);

        var enDb = await context.Reservas.FirstOrDefaultAsync(r => r.Telefono == "987654321");
        Assert.NotNull(enDb);
        Assert.Equal("Kapping Gel", enDb.Servicio);
    }

    [Fact]
    public async Task Listar_FiltraPorEstadoYBusqueda()
    {
        var (_, reservaService, _) = CrearDependencias();
        var controller = new ReservasController(reservaService);

        await controller.Crear(new CrearReservaApiRequestDto
        {
            Nombre = "Luciana Gómez",
            Telefono = "911222333",
            Servicio = "Soft Gel",
            Fecha = DateOnly.FromDateTime(DateTime.Today),
            Horario = "Tarde 1 (13:00 - 16:30)"
        });

        await controller.Crear(new CrearReservaApiRequestDto
        {
            Nombre = "Camila Torres",
            Telefono = "944555666",
            Servicio = "Pedicura Spa",
            Fecha = DateOnly.FromDateTime(DateTime.Today),
            Horario = "Tarde 2 (16:30 - 19:30)"
        });

        var result = await controller.Listar(null, "Luciana", null);
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var lista = Assert.IsType<List<ReservaItemDto>>(okResult.Value);

        Assert.Single(lista);
        Assert.Equal("Luciana Gómez", lista[0].Nombre);
    }

    [Fact]
    public async Task ObtenerSemana_Retorna6DiasConFranjasYTotales()
    {
        var (_, reservaService, _) = CrearDependencias();
        var controller = new ReservasController(reservaService);

        var hoy = DateOnly.FromDateTime(DateTime.Today);
        await controller.Crear(new CrearReservaApiRequestDto
        {
            Nombre = "Ana Maria",
            Telefono = "900111222",
            Servicio = "Uñas Esculpidas",
            Fecha = hoy,
            Horario = "Mañana"
        });

        var result = await controller.ObtenerSemana(hoy);
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var semana = Assert.IsType<SemanaAgendaDto>(okResult.Value);

        Assert.Equal(6, semana.Dias.Count); // Lunes a Sábado
        Assert.True(semana.TotalSemana >= 1);
    }

    [Fact]
    public async Task CambiarEstado_ActualizaEstadoDeReserva()
    {
        var (_, reservaService, _) = CrearDependencias();
        var controller = new ReservasController(reservaService);

        var createResult = await controller.Crear(new CrearReservaApiRequestDto
        {
            Nombre = "Sofia M.",
            Telefono = "988777666",
            Servicio = "Manicura Rusa",
            Fecha = DateOnly.FromDateTime(DateTime.Today),
            Horario = "Mañana"
        });
        var createdDto = Assert.IsType<ReservaItemDto>(((CreatedAtActionResult)createResult.Result!).Value);

        var patchResult = await controller.CambiarEstado(createdDto.Id, new CambiarEstadoDto { Estado = "Confirmada" });
        var okResult = Assert.IsType<OkObjectResult>(patchResult.Result);
        var updatedDto = Assert.IsType<ReservaItemDto>(okResult.Value);

        Assert.Equal("Confirmada", updatedDto.Estado);
        Assert.Equal(20.00m, updatedDto.MontoAbonado); // Seña automática
    }

    [Fact]
    public async Task ActualizarNotas_PersisteNotasEnBaseDeDatos()
    {
        var (_, reservaService, _) = CrearDependencias();
        var controller = new ReservasController(reservaService);

        var createResult = await controller.Crear(new CrearReservaApiRequestDto
        {
            Nombre = "Paola Ruiz",
            Telefono = "977666555",
            Servicio = "Soft Gel",
            Fecha = DateOnly.FromDateTime(DateTime.Today),
            Horario = "Mañana"
        });
        var createdDto = Assert.IsType<ReservaItemDto>(((CreatedAtActionResult)createResult.Result!).Value);

        var patchResult = await controller.ActualizarNotas(createdDto.Id, new ActualizarNotasDto { Notas = "Cutícula sensible, prefiere punta almendrada." });
        var okResult = Assert.IsType<OkObjectResult>(patchResult);

        var getResult = await controller.Listar(null, "Paola", null);
        var lista = Assert.IsType<List<ReservaItemDto>>(((OkObjectResult)getResult.Result!).Value);
        Assert.Equal("Cutícula sensible, prefiere punta almendrada.", lista[0].Notas);
    }

    [Fact]
    public void Cotizador_Calcular_RetornaPrecioExacto()
    {
        var (_, _, pricingEngine) = CrearDependencias();
        var controller = new CotizadorApiController(pricingEngine);

        var req = new CotizacionRequestDto
        {
            Tecnica = "kapping",
            Largo = "medio", // +15
            NailArt = "simple", // +15
            Retiro = "semipermanente" // +10
        };

        var result = controller.Calcular(req);
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var cot = Assert.IsType<CotizacionResponseDto>(okResult.Value);

        // Kapping base (65) + medio (15) + simple (15) + retiro (10) = 105
        Assert.Equal(105.00m, cot.PrecioTotal);
        Assert.Equal(20.00m, cot.MontoAbonoSugerido);
    }

    [Fact]
    public async Task Servicios_Listar_RetornaServiciosActivos()
    {
        var (context, reservaService, _) = CrearDependencias();
        context.Servicios.Add(new Servicio
        {
            Nombre = "Manicura Rusa Express",
            Categoria = "Uñas",
            PrecioBase = 50m,
            DuracionBaseMinutos = 45,
            Activo = true
        });
        await context.SaveChangesAsync();

        var controller = new ServiciosApiController(reservaService);
        var result = await controller.Listar();

        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var lista = Assert.IsType<List<ServicioDto>>(okResult.Value);
        Assert.Contains(lista, s => s.Nombre == "Manicura Rusa Express");
    }
}
