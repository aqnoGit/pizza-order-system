import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { ComandaService } from './comanda.service';

describe('ComandaService', () => {
  let service: ComandaService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ComandaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('cria a comanda com POST /comandas', () => {
    service.criar('m1').subscribe();
    const req = http.expectOne(`${environment.apiUrl}/comandas`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ mesaId: 'm1' });
    req.flush({});
  });

  it('busca a comanda aberta da mesa', () => {
    service.buscarAbertaDaMesa('m1').subscribe();
    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/comandas/aberta`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('mesaId')).toBe('m1');
    req.flush({});
  });

  it('busca os detalhes da comanda por id', () => {
    service.buscarPorId('c1').subscribe();
    const req = http.expectOne(`${environment.apiUrl}/comandas/c1`);
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('fecha a comanda com PATCH e a observacao', () => {
    service.fechar('c1', 'sem gelo', 'PIX').subscribe();
    const req = http.expectOne(`${environment.apiUrl}/comandas/c1/fechar`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ observacao: 'sem gelo', formaPagamento: 'PIX' });
    req.flush({});
  });
});
