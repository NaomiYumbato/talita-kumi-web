import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AdminLoginComponent } from './admin-login.component';
import { AuthService } from '../../../core/services/auth.service';

describe('AdminLoginComponent', () => {
  let component: AdminLoginComponent;
  let authServiceSpy: { login: any };
  let routerSpy: { navigate: any };

  beforeEach(async () => {
    authServiceSpy = {
      login: () => of({ token: 'jwt-token', expiracion: '2026-11-10T20:00:00Z', usuario: 'admin', nombreCompleto: 'Naomi' })
    };

    routerSpy = {
      navigate: () => Promise.resolve(true)
    };

    await TestBed.configureTestingModule({
      imports: [AdminLoginComponent],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(AdminLoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should initialize with an empty and invalid form', () => {
    expect(component).toBeTruthy();
    expect(component.loginForm.valid).toBe(false);
  });

  it('should validate required fields', () => {
    const usuarioControl = component.loginForm.controls['usuario'];
    const passwordControl = component.loginForm.controls['password'];

    usuarioControl.setValue('');
    passwordControl.setValue('');
    expect(component.loginForm.valid).toBe(false);

    usuarioControl.setValue('admin');
    passwordControl.setValue('Secret123!');
    expect(component.loginForm.valid).toBe(true);
  });

  it('should call authService.login and navigate to /admin on submit', () => {
    let navigatedTo: string[] = [];
    routerSpy.navigate = (cmd: string[]) => {
      navigatedTo = cmd;
      return Promise.resolve(true);
    };

    component.loginForm.setValue({
      usuario: 'admin',
      password: 'Password123!'
    });

    component.onSubmit();

    expect(navigatedTo).toEqual(['/admin']);
  });

  it('should show error message when login fails', () => {
    authServiceSpy.login = () => throwError(() => ({
      status: 401,
      error: { mensaje: 'Credenciales inválidas' }
    }));

    component.loginForm.setValue({
      usuario: 'wrong',
      password: 'wrong'
    });

    component.onSubmit();

    expect(component.errorMessage()).toBe('Credenciales inválidas');
  });
});
