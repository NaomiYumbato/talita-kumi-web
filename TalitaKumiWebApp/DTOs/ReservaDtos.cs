using System.ComponentModel.DataAnnotations;

namespace TalitaKumiWebApp.DTOs;

public class ReservaItemDto
{
    public int Id { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string NombreCliente => Nombre;
    public string Telefono { get; set; } = string.Empty;
    public string Servicio { get; set; } = string.Empty;
    public int? ServicioId { get; set; }
    public string Fecha { get; set; } = string.Empty;
    public string Horario { get; set; } = string.Empty;
    public string FranjaHoraria => Horario;
    public string Turno { get; set; } = string.Empty;
    public decimal PrecioEstimado { get; set; }
    public decimal Total => PrecioEstimado;
    public decimal MontoAbonado { get; set; }
    public decimal Deposito => MontoAbonado;
    public decimal SaldoPendiente => Math.Max(0, PrecioEstimado - MontoAbonado);
    public decimal Saldo => SaldoPendiente;
    public string Estado { get; set; } = "Pendiente";
    public string? Notas { get; set; }
    public DateTime FechaCreacion { get; set; }
}

public class CrearReservaApiRequestDto
{
    private string _nombre = string.Empty;
    private string _horario = string.Empty;
    private decimal? _precioEstimado;

    [Required(ErrorMessage = "El nombre de la clienta es obligatorio.")]
    [MaxLength(100)]
    public string Nombre
    {
        get => !string.IsNullOrWhiteSpace(_nombre) ? _nombre : (NombreCliente ?? string.Empty);
        set => _nombre = value;
    }

    public string? NombreCliente
    {
        get => _nombre;
        set { if (string.IsNullOrWhiteSpace(_nombre) && !string.IsNullOrWhiteSpace(value)) _nombre = value; }
    }

    [Required(ErrorMessage = "El teléfono de contacto es obligatorio.")]
    [MaxLength(30)]
    public string Telefono { get; set; } = string.Empty;

    [Required(ErrorMessage = "El servicio es obligatorio.")]
    [MaxLength(150)]
    public string Servicio { get; set; } = string.Empty;

    public int? ServicioId { get; set; }

    [Required(ErrorMessage = "La fecha es obligatoria.")]
    public DateOnly Fecha { get; set; }

    [Required(ErrorMessage = "El horario es obligatorio.")]
    [MaxLength(50)]
    public string Horario
    {
        get => !string.IsNullOrWhiteSpace(_horario) ? _horario : (FranjaHoraria ?? string.Empty);
        set => _horario = value;
    }

    public string? FranjaHoraria
    {
        get => _horario;
        set { if (string.IsNullOrWhiteSpace(_horario) && !string.IsNullOrWhiteSpace(value)) _horario = value; }
    }

    public decimal? PrecioEstimado
    {
        get => _precioEstimado ?? Total;
        set => _precioEstimado = value;
    }

    public decimal? Total
    {
        get => _precioEstimado;
        set { if (_precioEstimado == null) _precioEstimado = value; }
    }

    public decimal? MontoAbonado { get; set; }
    public decimal? Deposito
    {
        get => MontoAbonado;
        set { if (MontoAbonado == null) MontoAbonado = value; }
    }
    public string? Notas { get; set; }
}

public class CambiarEstadoDto
{
    private string _estado = string.Empty;

    [Required(ErrorMessage = "El estado es requerido.")]
    public string Estado
    {
        get => !string.IsNullOrWhiteSpace(_estado) ? _estado : (NuevoEstado ?? string.Empty);
        set => _estado = value;
    }

    public string? NuevoEstado
    {
        get => _estado;
        set { if (string.IsNullOrWhiteSpace(_estado) && !string.IsNullOrWhiteSpace(value)) _estado = value; }
    }
}

public class ActualizarNotasDto
{
    public string? Notas { get; set; }
}

public class SemanaAgendaDto
{
    public string InicioSemana { get; set; } = string.Empty;
    public string FechaInicio => InicioSemana;
    public string FinSemana { get; set; } = string.Empty;
    public string FechaFin => FinSemana;
    public string SemanaFormateada { get; set; } = string.Empty;
    public int TotalSemana { get; set; }
    public int TotalConfirmadas { get; set; }
    public int TotalPendientes { get; set; }
    public int TotalFinalizadas { get; set; }
    public int TotalCanceladas { get; set; }
    public List<DiaAgendaDto> Dias { get; set; } = new();
}

public class DiaAgendaDto
{
    public string Fecha { get; set; } = string.Empty;
    public string NombreDia { get; set; } = string.Empty;
    public string DiaNombre => NombreDia;
    public string FechaFormateada { get; set; } = string.Empty;
    public bool EsHoy { get; set; }
    public bool EsLaborable { get; set; } = true;
    public List<FranjaHorariaDto> Franjas { get; set; } = new();
}

public class FranjaHorariaDto
{
    public string Turno { get; set; } = string.Empty;
    public string HorarioTexto { get; set; } = string.Empty;
    public List<ReservaItemDto> Citas { get; set; } = new();
}

public class ServicioDto
{
    public int Id { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string Categoria { get; set; } = string.Empty;
    public string? Descripcion { get; set; }
    public decimal PrecioBase { get; set; }
    public int DuracionBaseMinutos { get; set; }
    public bool EsPersonalizableConBot { get; set; }
}
