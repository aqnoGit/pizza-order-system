import { Injectable, InjectionToken, inject } from '@angular/core';
import { Client, IMessage } from '@stomp/stompjs';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface PedidoPronto {
  pedidoId: string;
  numeroMesa: number;
  descricao: string;
}

export const TOPICO_PEDIDOS_PRONTOS = '/topic/garcom/pedidos-prontos';
export const ATRASO_RECONEXAO_MS = 5000;

export const CRIAR_CLIENTE_STOMP = new InjectionToken<() => Client>('CRIAR_CLIENTE_STOMP', {
  providedIn: 'root',
  factory: () => () =>
    new Client({ brokerURL: environment.wsStompUrl, reconnectDelay: ATRASO_RECONEXAO_MS }),
});

@Injectable({ providedIn: 'root' })
export class PedidosProntosService {
  private readonly criarCliente = inject(CRIAR_CLIENTE_STOMP);

  escutar(): Observable<PedidoPronto> {
    return new Observable<PedidoPronto>((assinante) => {
      const cliente = this.criarCliente();
      cliente.onConnect = () => {
        cliente.subscribe(TOPICO_PEDIDOS_PRONTOS, (mensagem: IMessage) =>
          assinante.next(JSON.parse(mensagem.body) as PedidoPronto),
        );
      };
      cliente.activate();
      return () => {
        cliente.deactivate();
      };
    });
  }
}
