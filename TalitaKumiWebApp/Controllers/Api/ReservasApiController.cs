using System.Globalization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TalitaKumiWebApp.DTOs;
using TalitaKumiWebApp.Models;
using TalitaKumiWebApp.Services;
using TalitaKumiWebApp.ViewModels.Admin;

namespace TalitaKumiWebApp.Controllers.Api;

[ApiController]
[Route("api/[controller]")]
[Route("api/reservas")]
public class ReservasController : ControllerBase
{
    private readonly IReservaService _reservaService;

    public ReservasController(IReservaService reservaService)
    {
        _reservaService = reservaService;
    }

    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme)]
    [HttpGet]
    public async Task<ActionResult<List<ReservaItemDto>>> Listar(
        [FromQuery] DateOnly? fecha,
        [FromQuery] string? busqueda,
        [FromQuery] string? estado)
    {
        var reservas = await _reservaService.ObtenerReservasFiltradasAsync(fecha, busqueda, estado);
        var dtos = reservas.Select(MapearReserva).ToList();
        return Ok(dtos);
    }

    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme)]
    [HttpGet("semana")]
    public async Task<ActionResult<SemanaAgendaDto>> ObtenerSemana(
        [FromQuery] DateOnly? fecha = null,
        [FromQuery] DateOnly? fechaReferencia = null)
    {
        var fechaBase = fecha ?? fechaReferencia ?? DateOnly.FromDateTime(DateTime.Today);
        int delta = (int)fechaBase.DayOfWeek;
        if (delta == 0) delta = 7; // Domingo -> 7
        var inicioSemana = fechaBase.AddDays(1 - delta); // Lunes
        var finSemana = inicioSemana.AddDays(5);          // Sábado

        var reservas = await _reservaService.ObtenerReservasSemanaAsync(inicioSemana, finSemana);

        var cultura = new CultureInfo("es-ES");
        var hoy = DateOnly.FromDateTime(DateTime.Today);

        var semanaDto = new SemanaAgendaDto
        {
            InicioSemana = inicioSemana.ToString("yyyy-MM-dd"),
            FinSemana = finSemana.ToString("yyyy-MM-dd"),
            SemanaFormateada = $"Semana del {inicioSemana.ToString("dd 'de' MMMM", cultura)} al {finSemana.ToString("dd 'de' MMMM, yyyy", cultura)}",
            TotalSemana = reservas.Count,
            TotalConfirmadas = reservas.Count(r => r.Estado == "Confirmada"),
            TotalPendientes = reservas.Count(r => r.Estado == "Pendiente"),
            TotalFinalizadas = reservas.Count(r => r.Estado == "Finalizada"),
            TotalCanceladas = reservas.Count(r => r.Estado == "Cancelada"),
            Dias = new List<DiaAgendaDto>()
        };

        for (int i = 0; i < 6; i++)
        {
            var diaFecha = inicioSemana.AddDays(i);
            var reservasDia = reservas.Where(r => r.Fecha == diaFecha).ToList();

            var diaDto = new DiaAgendaDto
            {
                Fecha = diaFecha.ToString("yyyy-MM-dd"),
                NombreDia = cultura.DateTimeFormat.GetDayName((DayOfWeek)((int)diaFecha.DayOfWeek)),
                FechaFormateada = diaFecha.ToString("dd 'de' MMMM", cultura),
                EsHoy = diaFecha == hoy,
                Franjas = new List<FranjaHorariaDto>
                {
                    new FranjaHorariaDto
                    {
                        Turno = "Mañana",
                        HorarioTexto = "10:00 - 13:00",
                        Citas = reservasDia.Where(r => AdminDashboardViewModel.CorrespondeATurno(r.Horario, "Mañana")).Select(MapearReserva).ToList()
                    },
                    new FranjaHorariaDto
                    {
                        Turno = "Tarde 1",
                        HorarioTexto = "13:00 - 16:30",
                        Citas = reservasDia.Where(r => AdminDashboardViewModel.CorrespondeATurno(r.Horario, "Tarde 1")).Select(MapearReserva).ToList()
                    },
                    new FranjaHorariaDto
                    {
                        Turno = "Tarde 2",
                        HorarioTexto = "16:30 - 19:30",
                        Citas = reservasDia.Where(r => AdminDashboardViewModel.CorrespondeATurno(r.Horario, "Tarde 2")).Select(MapearReserva).ToList()
                    }
                }
            };

            semanaDto.Dias.Add(diaDto);
        }

        return Ok(semanaDto);
    }

    [AllowAnonymous]
    [HttpGet("disponibilidad")]
    public async Task<ActionResult<DisponibilidadFechaDto>> Disponibilidad([FromQuery] DateOnly? fecha)
    {
        var f = fecha ?? DateOnly.FromDateTime(DateTime.Today);
        var disp = await _reservaService.ObtenerDisponibilidadFechaAsync(f);
        return Ok(disp);
    }

    [AllowAnonymous]
    [HttpGet("fechas-ocupadas")]
    public async Task<ActionResult<IEnumerable<string>>> ObtenerFechasOcupadas([FromQuery] DateOnly? desde, [FromQuery] DateOnly? hasta)
    {
        var d = desde ?? DateOnly.FromDateTime(DateTime.Today);
        var h = hasta ?? d.AddDays(30);
        var fechas = await _reservaService.ObtenerFechasCompletamenteOcupadasAsync(d, h);
        return Ok(fechas.Select(f => f.ToString("yyyy-MM-dd")));
    }

    [AllowAnonymous]
    [HttpPost]
    public async Task<ActionResult<ReservaItemDto>> Crear([FromBody] CrearReservaApiRequestDto req)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        var reserva = new Reserva
        {
            Nombre = req.Nombre.Trim(),
            Telefono = req.Telefono.Trim(),
            Servicio = req.Servicio.Trim(),
            ServicioId = req.ServicioId,
            Fecha = req.Fecha,
            Horario = req.Horario.Trim(),
            PrecioEstimado = req.PrecioEstimado ?? 0m,
            MontoAbonado = req.MontoAbonado ?? 0m,
            Estado = "Pendiente",
            Notas = req.Notas,
            FechaCreacion = DateTime.UtcNow
        };

        var creada = await _reservaService.CrearReservaAsync(reserva);
        return CreatedAtAction(nameof(Listar), new { id = creada.Id }, MapearReserva(creada));
    }

    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme)]
    [HttpPatch("{id}/estado")]
    public async Task<ActionResult<ReservaItemDto>> CambiarEstado(int id, [FromBody] CambiarEstadoDto req)
    {
        if (string.IsNullOrWhiteSpace(req.Estado))
        {
            return BadRequest(new { message = "El estado no puede estar vacío." });
        }

        var ok = await _reservaService.ActualizarEstadoAsync(id, req.Estado.Trim());
        if (!ok)
        {
            return NotFound(new { message = "Reserva no encontrada." });
        }

        var reserva = await _reservaService.ObtenerPorIdAsync(id);
        return Ok(MapearReserva(reserva!));
    }

    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme)]
    [HttpPatch("{id}/notas")]
    public async Task<IActionResult> ActualizarNotas(int id, [FromBody] ActualizarNotasDto req)
    {
        var ok = await _reservaService.ActualizarNotasAsync(id, req.Notas ?? string.Empty);
        if (!ok)
        {
            return NotFound(new { message = "Reserva no encontrada." });
        }

        return Ok(new { success = true, id, notas = req.Notas });
    }

    // Métodos para compatibilidad con suite de pruebas ApiControllerTests existentes
    [HttpGet("todas")]
    public async Task<ActionResult<List<Reserva>>> ObtenerTodas()
    {
        var lista = await _reservaService.ObtenerReservasAsync();
        return Ok(lista);
    }

    [HttpPost("directa")]
    public async Task<ActionResult<Reserva>> CrearReserva([FromBody] Reserva reserva)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            var guardada = await _reservaService.CrearReservaAsync(reserva);
            return CreatedAtAction(nameof(ObtenerTodas), new { id = guardada.Id }, guardada);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpGet("disponibilidad-detalle")]
    public async Task<ActionResult<DisponibilidadFechaDto>> ObtenerDisponibilidad([FromQuery] DateOnly? fecha)
    {
        var f = fecha ?? DateOnly.FromDateTime(DateTime.Today);
        var disp = await _reservaService.ObtenerDisponibilidadFechaAsync(f);
        return Ok(disp);
    }

    private static ReservaItemDto MapearReserva(Reserva r)
    {
        return new ReservaItemDto
        {
            Id = r.Id,
            Nombre = r.Nombre,
            Telefono = r.Telefono,
            Servicio = r.Servicio,
            ServicioId = r.ServicioId,
            Fecha = r.Fecha.ToString("yyyy-MM-dd"),
            Horario = r.Horario,
            Turno = AdminDashboardViewModel.DeterminarTurnoClave(r.Horario) ?? "Sin Turno",
            PrecioEstimado = r.PrecioEstimado,
            MontoAbonado = r.MontoAbonado,
            Estado = r.Estado,
            Notas = r.Notas,
            FechaCreacion = r.FechaCreacion
        };
    }
}
