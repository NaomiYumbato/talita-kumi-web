import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  LoginRequest,
  LoginResponse,
  PerfilResponse,
  ActualizarPerfilRequest,
  ActualizarPerfilResponse,
  UserSession
} from '../models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/auth`;

  private readonly TOKEN_KEY = 'tk_token';
  private readonly USER_KEY = 'tk_user';

  readonly currentUser = signal<UserSession | null>(this.loadUserFromStorage());
  readonly isAuthenticated = computed(() => !!this.currentUser() && !!this.getToken());

  initFromStorage(): void {
    this.currentUser.set(this.loadUserFromStorage());
  }

  private loadUserFromStorage(): UserSession | null {
    try {
      const userJson = localStorage.getItem(this.USER_KEY);
      const token = localStorage.getItem(this.TOKEN_KEY);
      if (userJson && token) {
        return JSON.parse(userJson);
      }
    } catch {
      this.clearStorage();
    }
    return null;
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  login(credentials: LoginRequest): Observable<LoginResponse> {
    const payload = {
      username: credentials.username || credentials.usuario,
      usuario: credentials.usuario || credentials.username,
      password: credentials.password
    };

    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, payload).pipe(
      tap(res => {
        if (res.token) {
          const username = res.user?.username || res.usuario || res.username || payload.username || '';
          const nombreCompleto = res.user?.nombreCompleto || res.nombreCompleto || username;
          const session: UserSession = {
            usuario: username,
            nombreCompleto: nombreCompleto,
            token: res.token
          };
          localStorage.setItem(this.TOKEN_KEY, res.token);
          localStorage.setItem(this.USER_KEY, JSON.stringify(session));
          this.currentUser.set(session);
        }
      })
    );
  }

  logout(): Observable<any> {
    return this.http.post(`${this.apiUrl}/logout`, {}).pipe(
      tap({
        next: () => this.clearStorage(),
        error: () => this.clearStorage()
      })
    );
  }

  obtenerPerfil(): Observable<PerfilResponse> {
    return this.http.get<PerfilResponse>(`${this.apiUrl}/perfil`);
  }

  actualizarPerfil(request: ActualizarPerfilRequest): Observable<ActualizarPerfilResponse> {
    const payload = {
      nuevoUsername: request.nuevoUsername || request.nuevoUsuario,
      nuevoUsuario: request.nuevoUsuario || request.nuevoUsername,
      nombreCompleto: request.nombreCompleto,
      passwordActual: request.passwordActual,
      nuevoPassword: request.nuevoPassword,
      confirmarPassword: request.confirmarPassword
    };

    return this.http.post<ActualizarPerfilResponse>(`${this.apiUrl}/actualizar-perfil`, payload).pipe(
      tap(res => {
        const newToken = res.token || this.getToken() || '';
        if (res.token) {
          localStorage.setItem(this.TOKEN_KEY, res.token);
        }
        const username = res.user?.username || res.usuario || payload.nuevoUsername || '';
        const nombreCompleto = res.user?.nombreCompleto || res.nombreCompleto || username;
        const updatedSession: UserSession = {
          usuario: username,
          nombreCompleto: nombreCompleto,
          token: newToken
        };
        localStorage.setItem(this.USER_KEY, JSON.stringify(updatedSession));
        this.currentUser.set(updatedSession);
      })
    );
  }

  clearStorage(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUser.set(null);
  }
}
