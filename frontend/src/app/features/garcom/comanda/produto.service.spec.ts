import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { ProdutoService } from './produto.service';

describe('ProdutoService', () => {
  it('lista os produtos disponiveis com GET /produtos', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    let recebidos: unknown;
    TestBed.inject(ProdutoService)
      .listarDisponiveis()
      .subscribe((produtos) => (recebidos = produtos));

    const req = http.expectOne(`${environment.apiUrl}/produtos`);
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 'p1' }]);

    expect(recebidos).toEqual([{ id: 'p1' }]);
    http.verify();
  });
});
