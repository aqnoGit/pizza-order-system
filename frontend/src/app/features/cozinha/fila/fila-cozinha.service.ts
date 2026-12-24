import { API, TOPICOS } from '../../../core/config/caminhos';
import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { IMessage } from '@stomp/stompjs';
import { CRIAR_CLIENTE_STOMP } from '../../../core/notificacoes/pedidos-prontos.service';
import { ItemPedidoCozinha, PedidoCozinha, StatusPedidoCozinha } from './pedido-cozinha';



const MENSAGEM_ERRO_STATUS = 'Não foi possível atualizar o pedido. Tente novamente.';
/**
 * A fila se atualiza pelos avisos do servidor (pedido novo ou mudança de status). Esta conferência
 * é só uma garantia, caso algum aviso se perca; além dela, a tela confere quando a conexão volta
 * e quando a aba volta a ficar visível.
 */
const INTERVALO_GARANTIA_MS = 5 * 60000;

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
  retirada: boolean;
}

/** O servidor envia datas em UTC, sem indicar o fuso; aqui elas são lidas como UTC. */
function paraMilissegundos(texto: string): number {
  return new Date(texto.replace(/(\.\d{3})\d+/, '$1') + 'Z').getTime();
}

function paraItem(api: ItemFilaApi): ItemPedidoCozinha {
  const ehPizza = api.sabores.length > 0 || api.tamanho != null;
  const observacoes = [api.borda ? `Borda: ${api.borda}` : null, api.observacao].filter(
    (texto): texto is string => texto !== null,
  );
  return {
    tipo: ehPizza ? 'PIZZA' : 'OUTRO',
    tamanho: api.tamanho === 'GRANDE' ? 'G' : api.tamanho === 'MEDIA' ? 'M' : null,
    sabores: api.sabores.length > 0 ? api.sabores : [api.nomeProduto],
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
    retirada: api.retirada,
    itens: api.itens.map(paraItem).sort((a, b) => Number(b.tipo === 'PIZZA') - Number(a.tipo === 'PIZZA')),
  };
}

@Injectable({ providedIn: 'root' })
export class FilaCozinhaService {
  private readonly http = inject(HttpClient);
  private readonly criarCliente = inject(CRIAR_CLIENTE_STOMP);

  private readonly pedidos = signal<PedidoCozinha[]>([]);
  /**
   * Mudanças feitas nesta tela que o servidor ainda não confirmou. Enquanto estão aqui, uma
   * conferência com o servidor que chegue nesse meio-tempo (ainda com o status antigo) não
   * devolve o pedido para a coluna de antes.
   */
  private readonly pendentes = new Map<string, Pick<PedidoCozinha, 'status' | 'iniciadoEm'>>();
  /** Conta as conferências: só a última pedida vale, uma resposta atrasada é descartada. */
  private ultimaConferencia = 0;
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
    setInterval(() => this.carregar(), INTERVALO_GARANTIA_MS);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.carregar();
      }
    });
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

  /**
   * Muda o pedido de coluna na hora (sem esperar o servidor, que pode demorar em computador ou internet
   * lentos) e só depois confirma com o servidor; se ele recusar, a tela volta como estava.
   */
  private mudarStatus(pedido: PedidoCozinha, status: StatusPedidoCozinha, depois?: () => void): void {
    const prontosAntes = this.prontos();
    const mudanca = { status, iniciadoEm: status === 'EM_PREPARO' ? Date.now() : pedido.iniciadoEm };
    this.pendentes.set(pedido.id, mudanca);
    this.pedidos.update((lista) => lista.map((item) => (item.id === pedido.id ? { ...item, ...mudanca } : item)));
    depois?.();
    const terminar = (): void => {
      if (this.pendentes.get(pedido.id) === mudanca) {
        this.pendentes.delete(pedido.id);
      }
    };
    this.http.patch(API.pedidos.status(pedido.id), { status }).subscribe({
      next: () => {
        terminar();
        this.carregar();
      },
      error: () => {
        terminar();
        this.prontos.set(prontosAntes);
        this.erro.set(MENSAGEM_ERRO_STATUS);
        this.carregar();
      },
    });
  }

  carregar(): void {
    const conferencia = ++this.ultimaConferencia;
    this.http.get<PedidoFilaApi[]>(API.pedidos.fila).subscribe({
      next: (lista) => {
        if (conferencia !== this.ultimaConferencia) {
          return;
        }
        const pedidos = lista.map((api) => {
          const pedido = paraPedido(api);
          const pendente = this.pendentes.get(pedido.id);
          return pendente ? { ...pedido, ...pendente } : pedido;
        });
        // Sem mudança desde a última conferência, a tela não é redesenhada.
        if (JSON.stringify(pedidos) !== JSON.stringify(this.pedidos())) {
          this.pedidos.set(pedidos);
        }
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
    let primeiraConexao = true;
    cliente.onConnect = () => {
      // Ao reconectar (internet caiu, servidor reiniciou), confere o que mudou nesse tempo.
      if (!primeiraConexao) {
        this.carregar();
      }
      primeiraConexao = false;
      cliente.subscribe(TOPICOS.filaPedidos, (_mensagem: IMessage) => {
        this.novosPedidos.update((total) => total + 1);
        this.carregar();
      });
      // Mudança de status não toca o sino: só atualiza a fila.
      cliente.subscribe(TOPICOS.statusFila, (_mensagem: IMessage) => this.carregar());
    };
    cliente.activate();
  }
}
