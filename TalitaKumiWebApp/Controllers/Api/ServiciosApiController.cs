using Microsoft.AspNetCore.Mvc;
using TalitaKumiWebApp.DTOs;
using TalitaKumiWebApp.Services;

namespace TalitaKumiWebApp.Controllers.Api;

[ApiController]
[Route("api/servicios")]
public class ServiciosApiController : ControllerBase
{
    private readonly IReservaService _reservaService;

    public ServiciosApiController(IReservaService reservaService)
    {
        _reservaService = reservaService;
    }

    [HttpGet]
    public async Task<ActionResult<List<ServicioDto>>> Listar()
    {
        var servicios = await _reservaService.ObtenerServiciosActivosAsync();
        var dtos = servicios.Select(s => new ServicioDto
        {
            Id = s.Id,
            Nombre = s.Nombre,
            Categoria = s.Categoria,
            Descripcion = s.Descripcion,
            PrecioBase = s.PrecioBase,
            DuracionBaseMinutos = s.DuracionBaseMinutos,
            EsPersonalizableConBot = s.EsPersonalizableConBot
        }).ToList();

        return Ok(dtos);
    }
}
