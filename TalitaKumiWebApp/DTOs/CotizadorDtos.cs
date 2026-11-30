using System.ComponentModel.DataAnnotations;

namespace TalitaKumiWebApp.DTOs;

public class CotizacionRequestDto
{
    [Required(ErrorMessage = "La técnica base es obligatoria.")]
    public string Tecnica { get; set; } = "Semipermanente";

    public string Largo { get; set; } = "Natural";

    public string NailArt { get; set; } = "Liso";

    public string Retiro { get; set; } = "Ninguno";
}

public class CotizacionResponseDto
{
    public decimal PrecioTotal { get; set; }
    public int DuracionMinutos { get; set; }
    public string PrecioFormateado { get; set; } = string.Empty;
    public string DuracionFormateada { get; set; } = string.Empty;
    public string ResumenServicio { get; set; } = string.Empty;
    public List<string> Detalles { get; set; } = new();
    public decimal MontoAbonoSugerido { get; set; } = 20.00m;
}
