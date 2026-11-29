import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { PedidoService } from './pedido.service';

describe('PedidoService', () => {
  it('cria o pedido da comanda com POST /comandas/:id/pedidos', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(PedidoService)
      .criar('c1', [{ produtoId: 'p1', quantidade: 2, tamanho: null, sabores: null, observacao: null, bordaId: null }])
      .subscribe();

    const req = http.expectOne(`${environment.apiUrl}/comandas/c1/pedidos`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ itens: [{ produtoId: 'p1', quantidade: 2, tamanho: null, sabores: null, observacao: null, bordaId: null }] });
    req.flush({});
    http.verify();
  });
});
