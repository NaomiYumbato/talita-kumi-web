using Microsoft.AspNetCore.Mvc;
using TalitaKumiWebApp.DTOs;
using TalitaKumiWebApp.Models.Cotizaciones;
using TalitaKumiWebApp.Services;

namespace TalitaKumiWebApp.Controllers.Api;

[ApiController]
[Route("api/cotizador")]
public class CotizadorApiController : ControllerBase
{
    private readonly INailPricingEngine _pricingEngine;

    public CotizadorApiController(INailPricingEngine pricingEngine)
    {
        _pricingEngine = pricingEngine;
    }

    [HttpPost("calcular")]
    public ActionResult<CotizacionResponseDto> Calcular([FromBody] CotizacionRequestDto req)
    {
        if (req == null || string.IsNullOrWhiteSpace(req.Tecnica))
        {
            return BadRequest(new { message = "La técnica base es obligatoria." });
        }

        var cotRequest = new CotizacionUñaRequest
        {
            Tecnica = req.Tecnica,
            Largo = req.Largo ?? "Natural",
            NailArt = req.NailArt ?? "Liso",
            Retiro = req.Retiro ?? "Ninguno"
        };

        var resultado = _pricingEngine.Calcular(cotRequest);

        return Ok(new CotizacionResponseDto
        {
            PrecioTotal = resultado.PrecioTotal,
            DuracionMinutos = resultado.DuracionMinutos,
            PrecioFormateado = resultado.PrecioFormateado,
            DuracionFormateada = resultado.DuracionFormateada,
            ResumenServicio = resultado.ResumenServicio,
            Detalles = resultado.Detalles,
            MontoAbonoSugerido = 20.00m
        });
    }
}
