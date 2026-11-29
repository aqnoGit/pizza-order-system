import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { Mesa } from './mesa';
import { MesasService } from './mesas.service';

describe('MesasService', () => {
  it('lista as mesas pela API', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(MesasService);
    const http = TestBed.inject(HttpTestingController);
    const mesas: Mesa[] = [{ id: 'a', numero: 1, status: 'LIVRE' }];
    let resultado: Mesa[] = [];

    service.listar().subscribe((lista) => (resultado = lista));
    const req = http.expectOne(`${environment.apiUrl}/mesas`);
    expect(req.request.method).toBe('GET');
    req.flush(mesas);

    expect(resultado).toEqual(mesas);
    http.verify();
  });
});
