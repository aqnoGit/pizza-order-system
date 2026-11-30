import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { IMessage } from '@stomp/stompjs';
import { environment } from '../../../../environments/environment';
import { CRIAR_CLIENTE_STOMP } from '../../../core/notificacoes/pedidos-prontos.service';
import { ItemPedidoCozinha, PedidoCozinha, StatusPedidoCozinha } from './pedido-cozinha';


export const TOPICO_FILA_PEDIDOS = '/topic/pedidos/fila';

const MENSAGEM_ERRO_STATUS = 'Não foi possível atualizar o pedido. Tente novamente.';
/** Confere a fila com o servidor de tempos em tempos, caso algum pedido tenha mudado em outra tela. */
const INTERVALO_ATUALIZACAO_MS = 15000;

type TamanhoApi = 'MEDIA' | 'GRANDE';

interface ItemFilaApi {
  produtoId: string;
  nomeProduto: string;
  quantidade: number;
  observacao: string | null;
  tamanho: TamanhoApi | null;
  sabores: string[];
  borda: string | null;
  categoria: string | null;
}

interface PedidoFilaApi {
  id: string;
  numeroMesa: number | null;
  registradoEm: string;
  status: StatusPedidoCozinha | 'ENTREGUE';
  inicioPreparo: string | null;
  itens: ItemFilaApi[];
  prioritario: boolean;
}

/** O servidor envia datas em UTC, sem indicar o fuso; aqui elas são lidas como UTC. */
function paraMilissegundos(texto: string): number {
  return new Date(texto.replace(/(\.\d{3})\d+/, '$1') + 'Z').getTime();
}

function paraItem(api: ItemFilaApi): ItemPedidoCozinha {
  const ehPizza = api.sabores.length > 0;
  const observacoes = [api.borda ? `Borda: ${api.borda}` : null, api.observacao].filter(
    (texto): texto is string => texto !== null,
  );
  return {
    tipo: ehPizza ? 'PIZZA' : 'OUTRO',
    tamanho: api.tamanho === 'GRANDE' ? 'G' : api.tamanho === 'MEDIA' ? 'M' : null,
    sabores: ehPizza ? api.sabores : [api.nomeProduto],
    quantidade: api.quantidade,
    observacao: observacoes.length ? observacoes.join(' · ') : null,
    calzone: /calzone/i.test(api.categoria ?? ''),
    borda: api.borda,
  };
}

function paraPedido(api: PedidoFilaApi): PedidoCozinha {
  return {
    id: api.id,
    numeroMesa: api.numeroMesa ?? 0,
    status: api.status === 'ENTREGUE' ? 'PRONTO' : api.status,
    registradoEm: paraMilissegundos(api.registradoEm),
    iniciadoEm: api.inicioPreparo ? paraMilissegundos(api.inicioPreparo) : null,
    observacao: null,
    prioritario: api.prioritario,
    itens: api.itens.map(paraItem).sort((a, b) => Number(b.tipo === 'PIZZA') - Number(a.tipo === 'PIZZA')),
  };
}

@Injectable({ providedIn: 'root' })
export class FilaCozinhaService {
  private readonly http = inject(HttpClient);
  private readonly criarCliente = inject(CRIAR_CLIENTE_STOMP);
  private readonly url = `${environment.apiUrl}/pedidos`;

  private readonly pedidos = signal<PedidoCozinha[]>([]);
  /** Pedidos aguardando a cozinha, na ordem de chegada. */
  readonly naFila = computed(() =>
    this.pedidos()
      .filter((pedido) => pedido.status === 'REGISTRADO')
      .sort((a, b) => Number(b.prioritario) - Number(a.prioritario)),
  );
  /** Pedidos em preparo. O primeiro é o que a cozinha está fazendo agora. */
  readonly emPreparo = computed(() => this.pedidos().filter((pedido) => pedido.status === 'EM_PREPARO'));
  /** Pedidos que já foram para o forno e aguardam a conclusão. */
  readonly noForno = computed(() => this.pedidos().filter((pedido) => pedido.status === 'NO_FORNO'));
  /** Pedidos marcados como prontos nesta sessão da tela. */
  readonly prontos = signal<PedidoCozinha[]>([]);
  /** Aumenta a cada pedido novo que chega, para a tela tocar o aviso sonoro. */
  readonly novosPedidos = signal(0);
  /** Só controla se a cozinha começa pedidos novos; não é guardado no servidor ainda. */
  readonly cozinhaAberta = signal(true);
  readonly carregando = signal(true);
  readonly erro = signal<string | null>(null);

  constructor() {
    this.carregar();
    this.conectar();
    setInterval(() => this.carregar(), INTERVALO_ATUALIZACAO_MS);
  }

  alternarCozinha(): void {
    this.cozinhaAberta.update((aberta) => !aberta);
  }

  /** Atual da cozinha vai para o forno; a cozinha fica livre para o próximo da fila. */
  enviarAoForno(pedido: PedidoCozinha): void {
    this.mudarStatus(pedido, 'NO_FORNO');
  }

  /** Só o forno concluindo dispara o aviso de pronto para o garçom. */
  marcarPronto(pedido: PedidoCozinha): void {
    this.mudarStatus(pedido, 'PRONTO', () =>
      this.prontos.update((lista) => [{ ...pedido, status: 'PRONTO' }, ...lista]),
    );
  }

  private mudarStatus(pedido: PedidoCozinha, status: StatusPedidoCozinha, depois?: () => void): void {
    this.http.patch(`${this.url}/${pedido.id}/status`, { status }).subscribe({
      next: () => {
        depois?.();
        this.carregar();
      },
      error: () => {
        this.erro.set(MENSAGEM_ERRO_STATUS);
        this.carregar();
      },
    });
  }

  carregar(): void {
    this.http.get<PedidoFilaApi[]>(`${this.url}/fila`).subscribe({
      next: (lista) => {
        this.pedidos.set(lista.map(paraPedido));
        this.carregando.set(false);
        this.erro.set(null);
      },
      error: () => {
        this.carregando.set(false);
        this.erro.set(MENSAGEM_ERRO_STATUS);
      },
    });
  }

  /** A cozinha puxa um pedido da fila para preparo. Só com a cozinha livre e aberta. */
  puxar(pedido: PedidoCozinha): void {
    if (this.emPreparo().length > 0 || !this.cozinhaAberta() || pedido.status !== 'REGISTRADO') {
      return;
    }
    this.mudarStatus(pedido, 'EM_PREPARO');
  }

  private conectar(): void {
    const cliente = this.criarCliente();
    cliente.onConnect = () => {
      cliente.subscribe(TOPICO_FILA_PEDIDOS, (_mensagem: IMessage) => {
        this.novosPedidos.update((total) => total + 1);
        this.carregar();
      });
    };
    cliente.activate();
  }
}
