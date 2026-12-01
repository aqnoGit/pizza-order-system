import { TOPICOS } from '../config/caminhos';
import { TestBed } from '@angular/core/testing';
import { Client } from '@stomp/stompjs';
import {
  CRIAR_CLIENTE_STOMP,
  PedidoPronto,
  PedidosProntosService,
} from './pedidos-prontos.service';

describe('PedidosProntosService', () => {
  const subscribe = vi.fn();
  const activate = vi.fn();
  const deactivate = vi.fn();
  let cliente: { onConnect?: () => void; subscribe: typeof subscribe; activate: typeof activate; deactivate: typeof deactivate };

  beforeEach(() => {
    subscribe.mockReset();
    activate.mockReset();
    deactivate.mockReset();
    cliente = { subscribe, activate, deactivate };
    TestBed.configureTestingModule({
      providers: [{ provide: CRIAR_CLIENTE_STOMP, useValue: () => cliente as unknown as Client }],
    });
  });

  it('assina o topico de pedidos prontos ao conectar e emite o pedido recebido', () => {
    const recebidos: PedidoPronto[] = [];
    TestBed.inject(PedidosProntosService)
      .escutar()
      .subscribe((pedido) => recebidos.push(pedido));

    expect(activate).toHaveBeenCalled();
    cliente.onConnect?.();
    expect(subscribe).toHaveBeenCalledWith(TOPICOS.garcomPedidosProntos, expect.any(Function));

    const aoReceber = subscribe.mock.calls[0][1] as (mensagem: { body: string }) => void;
    aoReceber({ body: JSON.stringify({ pedidoId: 'p1', numeroMesa: 7 }) });
    expect(recebidos).toEqual([{ pedidoId: 'p1', numeroMesa: 7 }]);
  });

  it('desativa o cliente ao cancelar a assinatura', () => {
    const assinatura = TestBed.inject(PedidosProntosService).escutar().subscribe();
    assinatura.unsubscribe();
    expect(deactivate).toHaveBeenCalled();
  });
});
