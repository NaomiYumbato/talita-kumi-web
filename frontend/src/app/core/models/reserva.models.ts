export type EstadoReserva = 'Pendiente' | 'Confirmada' | 'Finalizada' | 'Cancelada';

export interface ReservaItem {
  id: number;
  nombreCliente: string;
  telefono: string;
  fecha: string;
  franjaHoraria: string;
  servicio: string;
  total: number;
  deposito: number;
  saldo: number;
  estado: EstadoReserva;
  notas?: string | null;
  fechaCreacion: string;
  turno: string;
}

export interface CrearReservaRequest {
  nombreCliente: string;
  telefono: string;
  fecha: string;
  franjaHoraria: string;
  servicio: string;
  total: number;
  notas?: string;
}

export interface CambiarEstadoRequest {
  nuevoEstado: EstadoReserva;
}

export interface ActualizarNotasRequest {
  notas: string;
}

export interface FranjaHoraria {
  hora: string;
  disponible: boolean;
  razon?: string | null;
  turno: string;
}

export interface DiaAgenda {
  fecha: string;
  diaNombre: string;
  fechaFormateada: string;
  esLaborable: boolean;
  franjas: FranjaHoraria[];
}

export interface SemanaAgenda {
  fechaInicio: string;
  fechaFin: string;
  semanaFormateada: string;
  dias: DiaAgenda[];
  totalPendientes: number;
  totalConfirmadas: number;
  totalFinalizadas: number;
  totalCanceladas: number;
}
