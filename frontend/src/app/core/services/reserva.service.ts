import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ReservaItem,
  CrearReservaRequest,
  SemanaAgenda,
  FranjaHoraria,
  EstadoReserva
} from '../models/reserva.models';

@Injectable({
  providedIn: 'root'
})
export class ReservaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/reservas`;

  obtenerTodas(fecha?: string): Observable<ReservaItem[]> {
    let params = new HttpParams();
    if (fecha) {
      params = params.set('fecha', fecha);
    }
    return this.http.get<ReservaItem[]>(this.apiUrl, { params });
  }

  obtenerSemana(fechaReferencia?: string): Observable<SemanaAgenda> {
    let params = new HttpParams();
    if (fechaReferencia) {
      params = params.set('fecha', fechaReferencia).set('fechaReferencia', fechaReferencia);
    }
    return this.http.get<SemanaAgenda>(`${this.apiUrl}/semana`, { params });
  }

  obtenerDisponibilidad(fecha: string): Observable<FranjaHoraria[]> {
    const params = new HttpParams().set('fecha', fecha);
    return this.http.get<FranjaHoraria[]>(`${this.apiUrl}/disponibilidad`, { params });
  }

  crear(request: CrearReservaRequest): Observable<ReservaItem> {
    return this.http.post<ReservaItem>(this.apiUrl, request);
  }

  cambiarEstado(id: number, nuevoEstado: EstadoReserva): Observable<ReservaItem> {
    return this.http.put<ReservaItem>(`${this.apiUrl}/${id}/estado`, { nuevoEstado });
  }

  actualizarNotas(id: number, notas: string): Observable<ReservaItem> {
    return this.http.put<ReservaItem>(`${this.apiUrl}/${id}/notas`, { notas });
  }
}
