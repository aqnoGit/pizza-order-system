import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { authInterceptor } from './auth.interceptor';
import { CHAVE_TOKEN } from './auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controller.verify());

  it('envia o token no cabecalho Authorization para a API', () => {
    localStorage.setItem(CHAVE_TOKEN, 'jwt-abc');
    http.get(`${environment.apiUrl}/mesas`).subscribe();
    const req = controller.expectOne(`${environment.apiUrl}/mesas`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-abc');
    req.flush([]);
  });

  it('nao envia cabecalho quando nao ha token', () => {
    http.get(`${environment.apiUrl}/mesas`).subscribe();
    const req = controller.expectOne(`${environment.apiUrl}/mesas`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
  });

  it('nao envia o token para outros enderecos', () => {
    localStorage.setItem(CHAVE_TOKEN, 'jwt-abc');
    http.get('https://outro.exemplo/dados').subscribe();
    const req = controller.expectOne('https://outro.exemplo/dados');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
  });
});
