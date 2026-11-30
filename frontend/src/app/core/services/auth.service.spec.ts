import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse, ActualizarPerfilRequest, ActualizarPerfilResponse } from '../models/auth.models';

const storageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = `${value}`; },
    removeItem: (key: string) => { delete store[key]; },
    clear: () => { store = {}; }
  };
})();

Object.defineProperty(globalThis, 'localStorage', {
  value: storageMock,
  writable: true
});

describe('AuthService', () => {
  let service: AuthService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting?.verify();
    localStorage.clear();
  });

  it('should be created and initially not authenticated', () => {
    expect(service).toBeTruthy();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.getToken()).toBeNull();
    expect(service.currentUser()).toBeNull();
  });

  it('should login, store token and user session, and update signals', () => {
    const credentials: LoginRequest = { usuario: 'admin', password: 'Password123!' };
    const mockResponse: LoginResponse = {
      success: true,
      message: 'Inicio de sesión exitoso.',
      token: 'jwt-mock-token-xyz',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
      user: {
        username: 'admin',
        nombreCompleto: 'Administradora Naomi'
      },
      usuario: 'admin',
      nombreCompleto: 'Administradora Naomi'
    };

    service.login(credentials).subscribe(res => {
      expect(res.token).toBe('jwt-mock-token-xyz');
      expect(service.isAuthenticated()).toBe(true);
      expect(service.getToken()).toBe('jwt-mock-token-xyz');
      expect(service.currentUser()?.usuario).toBe('admin');
      expect(service.currentUser()?.nombreCompleto).toBe('Administradora Naomi');
      expect(localStorage.getItem('tk_token')).toBe('jwt-mock-token-xyz');
    });

    const req = httpTesting.expectOne(`${environment.apiUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.password).toBe('Password123!');
    expect(req.request.body.username).toBe('admin');
    req.flush(mockResponse);
  });

  it('should logout, clear local storage and reset signals', () => {
    localStorage.setItem('tk_token', 'mock-token');
    localStorage.setItem('tk_user', JSON.stringify({ usuario: 'admin', nombreCompleto: 'Naomi', token: 'mock-token' }));
    
    // Re-initialize state from storage
    service.initFromStorage();
    expect(service.isAuthenticated()).toBe(true);

    service.logout().subscribe(() => {
      expect(service.isAuthenticated()).toBe(false);
      expect(service.getToken()).toBeNull();
      expect(service.currentUser()).toBeNull();
      expect(localStorage.getItem('tk_token')).toBeNull();
      expect(localStorage.getItem('tk_user')).toBeNull();
    });

    const req = httpTesting.expectOne(`${environment.apiUrl}/auth/logout`);
    expect(req.request.method).toBe('POST');
    req.flush({ mensaje: 'Sesión cerrada' });
  });

  it('should actualizar perfil and update new token if provided', () => {
    const updateReq: ActualizarPerfilRequest = {
      nuevoUsuario: 'naomi.admin',
      nombreCompleto: 'Naomi Actualizada',
      passwordActual: 'OldPass123!',
      nuevoPassword: 'NewPass123!'
    };

    const mockResponse: ActualizarPerfilResponse = {
      success: true,
      message: 'Perfil actualizado',
      token: 'new-jwt-token-abc',
      usuario: 'naomi.admin',
      nombreCompleto: 'Naomi Actualizada',
      mensaje: 'Perfil actualizado'
    };

    service.actualizarPerfil(updateReq).subscribe(res => {
      expect(res.usuario).toBe('naomi.admin');
      expect(service.getToken()).toBe('new-jwt-token-abc');
      expect(service.currentUser()?.usuario).toBe('naomi.admin');
      expect(service.currentUser()?.nombreCompleto).toBe('Naomi Actualizada');
      expect(localStorage.getItem('tk_token')).toBe('new-jwt-token-abc');
    });

    const req = httpTesting.expectOne(`${environment.apiUrl}/auth/actualizar-perfil`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.nuevoUsername).toBe('naomi.admin');
    expect(req.request.body.nombreCompleto).toBe('Naomi Actualizada');
    req.flush(mockResponse);
  });
});
