import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../services/auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let authService: { getToken: () => string | null; clearStorage: () => void };
  let router: { navigate: (commands: string[]) => Promise<boolean> };

  beforeEach(() => {
    authService = {
      getToken: () => 'valid-bearer-token',
      clearStorage: () => {}
    };

    router = {
      navigate: () => Promise.resolve(true)
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router }
      ]
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should attach Authorization header when token exists and url is /api', () => {
    http.get('/api/reservas').subscribe();

    const req = httpTesting.expectOne('/api/reservas');
    expect(req.request.headers.get('Authorization')).toBe('Bearer valid-bearer-token');
    req.flush([]);
  });

  it('should handle 401 error by clearing storage and navigating to /admin/login', () => {
    let cleared = false;
    let navigatedTo: string[] = [];

    authService.clearStorage = () => { cleared = true; };
    router.navigate = (commands: string[]) => {
      navigatedTo = commands;
      return Promise.resolve(true);
    };

    http.get('/api/admin/data').subscribe({
      next: () => {},
      error: () => {}
    });

    const req = httpTesting.expectOne('/api/admin/data');
    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(cleared).toBe(true);
    expect(navigatedTo).toEqual(['/admin/login']);
  });
});
