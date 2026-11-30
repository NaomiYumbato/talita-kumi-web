export interface CotizacionRequest {
  tecnica: string;
  largo: number;
  nailArt: string;
  retiro: boolean;
}

export interface CotizacionResponse {
  tecnica: string;
  precioBase: number;
  largo: number;
  precioLargo: number;
  nailArt: string;
  precioNailArt: number;
  retiro: boolean;
  precioRetiro: number;
  total: number;
  deposito: number;
  saldo: number;
  duracionMinutos: number;
}
