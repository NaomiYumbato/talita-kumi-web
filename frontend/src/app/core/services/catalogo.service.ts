import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Servicio } from '../models/servicio.models';
import { CotizacionRequest, CotizacionResponse } from '../models/cotizador.models';

@Injectable({
  providedIn: 'root'
})
export class CatalogoService {
  private readonly http = inject(HttpClient);

  obtenerServicios(): Observable<Servicio[]> {
    return this.http.get<Servicio[]>(`${environment.apiUrl}/servicios`);
  }

  calcularCotizacion(request: CotizacionRequest): Observable<CotizacionResponse> {
    return this.http.post<CotizacionResponse>(`${environment.apiUrl}/cotizador/calcular`, request);
  }
}
