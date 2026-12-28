import { FuncionamentoService } from '../../core/funcionamento/funcionamento.service';
import { DadosPizzariaService } from '../../core/pizzaria/dados-pizzaria.service';
import { ROTAS } from '../../core/config/caminhos';
import { API } from '../../core/config/caminhos';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Observable, catchError, map, tap, throwError } from 'rxjs';
import {
  BordaEntrega,
  ClienteEntrega,
  EnderecoEntrega,
  FormaPagamentoEntrega,
  ItemPedidoEntrega,
  LinhaCardapio,
  PedidoEntrega,
  PontosEntrega,
  ProdutoApi,
  TemposDelivery,
  TamanhoEntrega,
  TipoCalzoneEntrega,
  TipoPizzaEntrega,
  bordasDoCardapio,
  tipoDoCalzone,
  linhasDoCardapio,
} from './dados';
import { Promocao, nomeDoItemDaPromocao, promocaoTemComida, resumoDaPromocao } from '../../shared/promocoes/promocao';

const CHAVE_CLIENTE = 'entrega.cliente';
const CHAVE_TOKEN = 'entrega.token';
const CHAVE_CARRINHO = 'entrega.carrinho';
const CHAVE_PIZZAS = 'entrega.pizzas';
const CHAVE_CALZONES = 'entrega.calzones';
const CHAVE_PROMOCOES = 'entrega.promocoes';
const CHAVE_SACOLA_ABERTA = 'entrega.sacolaAbertaEm';
const CHAVES_SACOLA = [CHAVE_CARRINHO, CHAVE_PIZZAS, CHAVE_CALZONES, CHAVE_PROMOCOES];
/** A sacola vale 4 horas contadas do primeiro item, mesmo que outros itens entrem depois. */
const VALIDADE_SACOLA_MS = 4 * 60 * 60 * 1000;
/** Fim da chave de uma bebida da sacola trocada por pontos. */
const SUFIXO_PONTOS = '|pontos';
const PREFIXO_PROMOCAO = 'promo:';

/** Sabores escolhidos para um item "à escolha" da promoção (posicao = qual item; um produto por unidade). */
export interface EscolhaPromocao {
  posicao: number;
  produtoIds: string[];
}

interface PromocaoNaSacola {
  promocaoId: string;
  quantidade: number;
  escolhas: EscolhaPromocao[];
}

/** Lê a sacola de promoções; aceita o formato antigo (id → quantidade). */
function lerPromocoesDaSacola(): Record<string, PromocaoNaSacola> {
  const salvo = ler<Record<string, number | PromocaoNaSacola>>(CHAVE_PROMOCOES, {});
  return Object.fromEntries(
    Object.entries(salvo).map(([chave, valor]) => [
      chave,
      typeof valor === 'number' ? { promocaoId: chave, quantidade: valor, escolhas: [] } : valor,
    ]),
  );
}

interface TokenResposta {
  token: string;
}

export interface PizzaMontada {
  id: string;
  tamanho: TamanhoEntrega;
  saboresIds: string[];
  nomesSabores: string[];
  bordaId: string | null;
  observacao: string | null;
  quantidade: number;
  /** Pizza trocada por pontos no cardápio de pontos. */
  porPontos?: boolean;
  /** A borda desta pizza foi trocada por pontos (a pizza é paga). */
  bordaPorPontos?: boolean;
}

export interface CalzoneMontado {
  id: string;
  produtoId: string;
  observacao: string | null;
  quantidade: number;
  porPontos?: boolean;
}

export interface ItemCarrinho {
  chave: string;
  produtoId: string;
  tamanho: TamanhoEntrega | null;
  bordaId: string | null;
  saboresIds: string[] | null;
  observacao: string | null;
  nome: string;
  rotulo: string;
  preco: number;
  quantidade: number;
  /** Item que é uma promoção inteira (combo ou desconto), com o preço fechado dela. */
  promocaoId?: string;
  /** Sabores escolhidos para os itens "à escolha" da promoção. */
  escolhas?: EscolhaPromocao[];
  /** Item trocado por pontos no cardápio de pontos (não é pago em dinheiro). */
  porPontos: boolean;
  /** Pontos de uma unidade, quando o item é trocado por pontos. */
  pontos: number | null;
  /** Pontos da borda trocada por pontos numa pizza paga. */
  pontosBorda: number | null;
  /** Parte em dinheiro de um item trocado por pontos (a pizza grande). */
  dinheiro?: number;
  /** Preço de uma unidade sem pontos (com a borda, mesmo se ela foi trocada por pontos). */
  precoCheio?: number;
}

export function chaveItem(produtoId: string, tamanho: TamanhoEntrega | null, bordaId: string | null): string {
  return `${produtoId}|${tamanho ?? ''}|${bordaId ?? ''}`;
}

function partirChave(chave: string): { produtoId: string; tamanho: TamanhoEntrega | null; bordaId: string | null } {
  const [produtoId, tamanho, bordaId] = chave.split('|');
  return {
    produtoId,
    tamanho: tamanho ? (tamanho as TamanhoEntrega) : null,
    bordaId: bordaId ? bordaId : null,
  };
}

function ler<T>(chave: string, padrao: T): T {
  try {
    const valor = localStorage.getItem(chave);
    return valor ? (JSON.parse(valor) as T) : padrao;
  } catch {
    return padrao;
  }
}

function gravar(chave: string, valor: unknown): void {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
  }
}

/** A sacola guardada passou das 4 horas desde o primeiro item (ou é de antes dessa regra). */
function sacolaVencida(): boolean {
  try {
    const abertaEm = Number(localStorage.getItem(CHAVE_SACOLA_ABERTA));
    return !abertaEm || Date.now() - abertaEm >= VALIDADE_SACOLA_MS;
  } catch {
    return false;
  }
}

/** Ao abrir o app, apaga a sacola guardada que já venceu, antes de ela aparecer na tela. */
function esvaziarSacolaVencida(): void {
  if (!sacolaVencida()) {
    return;
  }
  try {
    for (const chave of [...CHAVES_SACOLA, CHAVE_SACOLA_ABERTA]) {
      localStorage.removeItem(chave);
    }
  } catch {
  }
}

@Injectable({ providedIn: 'root' })
export class EntregaService {
  private readonly http = inject(HttpClient);
  private readonly sacolaConferida = esvaziarSacolaVencida();
  /** Marca a hora do primeiro item da sacola e apaga a marca quando ela fica vazia. */
  private readonly marcarAberturaDaSacola = effect(() => {
    const vazia =
      Object.keys(this.carrinhoSinal()).length === 0 &&
      this.pizzasSinal().length === 0 &&
      this.calzonesSinal().length === 0 &&
      Object.keys(this.promocoesNoCarrinho()).length === 0;
    try {
      if (vazia) {
        localStorage.removeItem(CHAVE_SACOLA_ABERTA);
      } else if (!localStorage.getItem(CHAVE_SACOLA_ABERTA)) {
        localStorage.setItem(CHAVE_SACOLA_ABERTA, String(Date.now()));
      }
    } catch {
    }
  });

  private readonly dadosPizzaria = inject(DadosPizzariaService);
  private readonly funcionamento = inject(FuncionamentoService);
  /** Taxa de entrega configurada pela gestão. */
  readonly taxa = computed(() => this.dadosPizzaria.dados().taxaEntrega);
  readonly cliente = signal<ClienteEntrega | null>(clienteSalvo());
  readonly linhas = signal<LinhaCardapio[]>([]);
  readonly bordas = signal<BordaEntrega[]>([]);
  readonly carregandoCardapio = signal(false);
  readonly erroCardapio = signal(false);
  /** Pedido que acabou de sair da sacola: a tela dele abre com a confirmação de envio (uma vez só). */
  private recemEnviado: PedidoEntrega | null = null;
  private readonly carrinhoSinal = signal<Record<string, number>>(ler<Record<string, number>>(CHAVE_CARRINHO, {}));
  readonly pizzasSinal = signal<PizzaMontada[]>(ler<PizzaMontada[]>(CHAVE_PIZZAS, []));
  readonly calzonesSinal = signal<CalzoneMontado[]>(ler<CalzoneMontado[]>(CHAVE_CALZONES, []));
  /** Promoções ativas (o que a página Promoções mostra) e as que estão no carrinho, com a quantidade. */
  readonly promocoes = signal<Promocao[]>([]);
  readonly carregandoPromocoes = signal(false);
  private promocoesCarregadas = false;
  /**
   * Promoções na sacola, por linha: a mesma promoção com sabores diferentes vira linhas separadas.
   * A chave da linha é o id da promoção (sem escolhas) ou id + escolhas.
   */
  private readonly promocoesNoCarrinho = signal<Record<string, PromocaoNaSacola>>(lerPromocoesDaSacola());
  /** Produtos disponíveis com a categoria, para escolher o sabor dos itens "à escolha" das promoções. */
  readonly produtosDisponiveis = signal<ProdutoApi[]>([]);
  /** Saldo de pontos do cliente logado (null enquanto não carregou). */
  readonly pontos = signal<PontosEntrega | null>(null);
  readonly erroPontos = signal(false);
  /** Última lista de pedidos recebida: as telas abrem com ela e atualizam por trás (null: ainda não veio). */
  readonly pedidos = signal<PedidoEntrega[] | null>(null);
  /** Pontos que a sacola está usando e quantos sobram do saldo. */
  readonly pontosUsados = computed(() =>
    this.itens().reduce(
      (soma, item) => soma + (item.porPontos ? (item.pontos ?? 0) * item.quantidade : 0) + (item.pontosBorda ?? 0),
      0,
    ),
  );
  readonly pontosRestantes = computed(() => (this.pontos()?.saldo ?? 0) - this.pontosUsados());

  readonly itens = computed<ItemCarrinho[]>(() => {
    const carrinho = this.carrinhoSinal();
    const linhas = this.linhas();
    const bordas = this.bordas();
    const itens: ItemCarrinho[] = [];
    for (const [chave, quantidade] of Object.entries(carrinho)) {
      if (quantidade <= 0) {
        continue;
      }
      const { produtoId, tamanho, bordaId } = partirChave(chave);
      const base = linhas.find((linha) => linha.produtoId === produtoId && linha.tamanho === tamanho);
      const borda = bordaId ? bordas.find((item) => item.id === bordaId) : undefined;
      const porPontos = chave.endsWith(SUFIXO_PONTOS);
      if (!base || (bordaId && !borda) || (porPontos && base.pontos === null)) {
        continue;
      }
      itens.push({
        chave,
        produtoId,
        tamanho,
        bordaId: borda ? borda.id : null,
        saboresIds: null,
        observacao: null,
        nome: base.nome,
        rotulo: [base.rotulo, borda ? `Borda ${borda.nome}` : ''].filter((texto) => texto !== '').join(' · '),
        preco: base.preco + (borda?.preco ?? 0),
        quantidade,
        porPontos,
        pontos: porPontos ? base.pontos : null,
        pontosBorda: null,
      });
    }
    for (const calzone of this.calzonesSinal()) {
      const base = linhas.find((linha) => linha.grupo === 'Calzone' && linha.produtoId === calzone.produtoId);
      const porPontos = !!calzone.porPontos;
      if (!base || (porPontos && base.pontos === null)) {
        continue;
      }
      itens.push({
        chave: `calzone:${calzone.id}`,
        produtoId: calzone.produtoId,
        tamanho: null,
        bordaId: null,
        saboresIds: null,
        observacao: calzone.observacao,
        nome: base.nome,
        rotulo: '',
        preco: base.preco,
        quantidade: calzone.quantidade,
        porPontos,
        pontos: porPontos ? base.pontos : null,
        pontosBorda: null,
      });
    }
    for (const [chaveLinha, linha] of Object.entries(this.promocoesNoCarrinho())) {
      const promocao = this.promocoes().find((item) => item.id === linha.promocaoId);
      if (!promocao || linha.quantidade <= 0) {
        continue;
      }
      itens.push({
        chave: PREFIXO_PROMOCAO + chaveLinha,
        produtoId: '',
        tamanho: null,
        bordaId: null,
        saboresIds: null,
        observacao: null,
        nome: promocao.nome,
        rotulo: this.resumoComEscolhas(promocao, linha.escolhas),
        preco: promocao.preco,
        quantidade: linha.quantidade,
        promocaoId: promocao.id,
        escolhas: linha.escolhas,
        porPontos: false,
        pontos: null,
        pontosBorda: null,
      });
    }
    for (const pizza of this.pizzasSinal()) {
      const porPontos = !!pizza.porPontos;
      const bordaPorPontos = !!pizza.bordaPorPontos && !!pizza.bordaId;
      const pontosBorda = bordaPorPontos ? this.pontosDaBorda(pizza.bordaId) : null;
      const pontosPizza = porPontos ? this.pontosDaPizza(pizza.tamanho, pizza.saboresIds) : null;
      if ((porPontos && pontosPizza === null) || (bordaPorPontos && pontosBorda === null)) {
        continue;
      }
      itens.push({
        chave: `pizza:${pizza.id}`,
        produtoId: pizza.saboresIds[0],
        tamanho: pizza.tamanho,
        bordaId: pizza.bordaId,
        saboresIds: pizza.saboresIds,
        observacao: pizza.observacao,
        nome: pizza.nomesSabores.join(' + '),
        rotulo: this.rotuloPizza(pizza),
        preco: this.precoPizza(pizza.tamanho, pizza.saboresIds, bordaPorPontos ? null : pizza.bordaId),
        quantidade: pizza.quantidade,
        porPontos,
        // Pizza de pontos com borda de pontos: a borda soma nos pontos da pizza.
        pontos: pontosPizza === null ? null : pontosPizza + (porPontos && pontosBorda !== null ? pontosBorda : 0),
        pontosBorda: porPontos ? null : pontosBorda,
        dinheiro: porPontos ? this.dinheiroNaTroca(pizza.tamanho) : 0,
        precoCheio: this.precoPizza(pizza.tamanho, pizza.saboresIds, pizza.bordaId),
      });
    }
    return itens;
  });
  readonly temComida = computed(() =>
    this.itens().some(
      (item) =>
        item.tamanho !== null ||
        item.chave.startsWith('calzone:') ||
        (!!item.promocaoId && promocaoTemComida(this.promocoes().find((promocao) => promocao.id === item.promocaoId) ?? { itens: [] })),
    ),
  );
  readonly quantidadeTotal = computed(() => this.itens().reduce((soma, item) => soma + item.quantidade, 0));
  /** A barra "Ver sacola" aparece com itens na sacola e a pizzaria aberta: a mesma regra em todas as telas. */
  readonly mostrarSacola = computed(() => this.quantidadeTotal() > 0 && this.funcionamento.aberta() !== false);
  /** Só o que é pago em dinheiro: dos itens trocados por pontos entra só a parte em dinheiro (pizza grande). */
  readonly subtotal = computed(() =>
    this.itens().reduce((soma, item) => soma + (item.porPontos ? (item.dinheiro ?? 0) : item.preco) * item.quantidade, 0),
  );
  readonly tempos = signal<TemposDelivery | null>(null);

  readonly retirada = signal(false);
  readonly taxaAtual = computed(() => (this.retirada() ? 0 : this.taxa()));
  readonly total = computed(() => this.subtotal() + (this.itens().length > 0 ? this.taxaAtual() : 0));

  carregarPontos(): void {
    if (!this.cliente()) {
      return;
    }
    this.erroPontos.set(false);
    this.http
      .get<PontosEntrega>(API.entrega.pontos, { headers: this.cabecalhos() })
      .pipe(catchError((erro: HttpErrorResponse) => this.tratarErro(erro)))
      .subscribe({ next: (pontos) => this.pontos.set(pontos), error: () => this.erroPontos.set(true) });
  }

  /** Pontos de uma pizza do cardápio de pontos (o sabor mais caro); null se algum sabor não está nele. */
  pontosDaPizza(tamanho: TamanhoEntrega, saboresIds: string[]): number | null {
    const pontos = saboresIds.map(
      (id) => this.linhas().find((linha) => linha.produtoId === id && linha.tamanho === tamanho)?.pontos ?? null,
    );
    return pontos.length === 0 || pontos.includes(null) ? null : Math.max(...(pontos as number[]));
  }

  /** Quanto se paga em dinheiro numa pizza trocada por pontos: só a grande tem essa parte. */
  dinheiroNaTroca(tamanho: TamanhoEntrega): number {
    return this.linhas().find((linha) => linha.tamanho === tamanho && linha.pontos !== null)?.dinheiro ?? 0;
  }

  private pontosDaBorda(bordaId: string | null): number | null {
    return this.bordas().find((borda) => borda.id === bordaId)?.pontos ?? null;
  }

  /** Coloca na sacola uma pizza (1 ou 2 sabores do cardápio de pontos) trocada por pontos. */
  trocarPizzaPorPontos(saboresIds: string[], tamanho: TamanhoEntrega, observacao: string | null = null): boolean {
    const pontos = this.pontosDaPizza(tamanho, saboresIds);
    if (pontos === null || pontos > this.pontosRestantes()) {
      return false;
    }
    this.adicionarPizza({ tamanho, saboresIds, bordaId: null, observacao, porPontos: true });
    return true;
  }

  trocarCalzonePorPontos(produtoId: string, observacao: string | null = null): boolean {
    const pontos = this.linhas().find((linha) => linha.grupo === 'Calzone' && linha.produtoId === produtoId)?.pontos;
    if (pontos == null || pontos > this.pontosRestantes()) {
      return false;
    }
    const calzone: CalzoneMontado = { id: novoId(), produtoId, observacao, quantidade: 1, porPontos: true };
    this.calzonesSinal.update((lista) => {
      const proxima = [...lista, calzone];
      gravar(CHAVE_CALZONES, proxima);
      return proxima;
    });
    return true;
  }

  trocarBebidaPorPontos(produtoId: string): boolean {
    const pontos = this.linhas().find((linha) => linha.produtoId === produtoId && linha.tamanho === null)?.pontos;
    if (pontos == null || pontos > this.pontosRestantes()) {
      return false;
    }
    this.alterarCarrinho(chaveItem(produtoId, null, null) + SUFIXO_PONTOS, 1);
    return true;
  }

  /** Pizzas da sacola que ainda não têm borda (onde a borda de pontos pode ir). */
  readonly pizzasSemBorda = computed(() =>
    this.itens().filter((item) => item.chave.startsWith('pizza:') && item.bordaId === null),
  );

  /** Põe a borda, trocada por pontos, numa pizza da sacola (uma unidade; se a linha tem mais, ela se divide). */
  colocarBordaPorPontos(chavePizza: string, bordaId: string): boolean {
    const id = chavePizza.slice('pizza:'.length);
    const pizza = this.pizzaPorId(id);
    const pontos = this.pontosDaBorda(bordaId);
    if (!pizza || pizza.bordaId || pontos === null || pontos > this.pontosRestantes()) {
      return false;
    }
    this.pizzasSinal.update((lista) => {
      const comBorda: PizzaMontada = { ...pizza, quantidade: 1, bordaId, bordaPorPontos: true };
      const proxima =
        pizza.quantidade > 1
          ? [...lista.map((item) => (item.id === id ? { ...item, quantidade: item.quantidade - 1 } : item)), { ...comBorda, id: novoId() }]
          : lista.map((item) => (item.id === id ? comBorda : item));
      gravar(CHAVE_PIZZAS, proxima);
      return proxima;
    });
    return true;
  }

  /** Tira a borda de pontos da pizza (a pizza continua na sacola). */
  tirarBordaPorPontos(chavePizza: string): void {
    const id = chavePizza.slice('pizza:'.length);
    this.pizzasSinal.update((lista) => {
      const proxima = lista.map((item) => (item.id === id ? { ...item, bordaId: null, bordaPorPontos: false } : item));
      gravar(CHAVE_PIZZAS, proxima);
      return proxima;
    });
  }

  carregarTempos(): void {
    this.http.get<TemposDelivery>(API.entrega.tempos).subscribe({
      next: (tempos) => this.tempos.set(tempos),
      error: () => undefined,
    });
  }

  calzonesDoTipo(tipo: TipoCalzoneEntrega): LinhaCardapio[] {
    return this.linhas().filter((linha) => linha.grupo === 'Calzone' && tipoDoCalzone(linha.nome) === tipo);
  }

  adicionarCalzone(produtoId: string, observacao: string | null, quantidade = 1): void {
    const calzone: CalzoneMontado = {
      id: novoId(),
      produtoId,
      observacao,
      quantidade,
    };
    this.calzonesSinal.update((lista) => {
      const proxima = [...lista, calzone];
      gravar(CHAVE_CALZONES, proxima);
      return proxima;
    });
  }

  saboresDoTipo(tipo: TipoPizzaEntrega, tamanho: TamanhoEntrega): LinhaCardapio[] {
    return this.linhas().filter((linha) => linha.tipoPizza === tipo && linha.tamanho === tamanho);
  }

  precoPizza(tamanho: TamanhoEntrega, saboresIds: string[], bordaId: string | null): number {
    const precos = saboresIds.map(
      (id) => this.linhas().find((linha) => linha.produtoId === id && linha.tamanho === tamanho)?.preco ?? 0,
    );
    const maiorSabor = precos.length > 0 ? Math.max(...precos) : 0;
    const borda = bordaId ? this.bordas().find((item) => item.id === bordaId) : undefined;
    return maiorSabor + (borda?.preco ?? 0);
  }

  rotuloPizza(pizza: PizzaMontada): string {
    const borda = pizza.bordaId ? this.bordas().find((item) => item.id === pizza.bordaId) : undefined;
    // Borda paga com pontos já tem o aviso próprio na sacola; aqui fica só o nome.
    return borda ? `Borda ${borda.nome}` : '';
  }

  /** Carrega as promoções ativas uma vez (e de novo quando pedido), para a página e o carrinho. */
  carregarPromocoes(forcar = false): void {
    if (this.promocoesCarregadas && !forcar) {
      return;
    }
    this.promocoesCarregadas = true;
    this.carregandoPromocoes.set(true);
    this.http.get<Promocao[]>(API.promocoes.ativas).subscribe({
      next: (lista) => {
        this.promocoes.set(lista);
        this.carregandoPromocoes.set(false);
        // Tira do carrinho promoção que foi pausada ou saiu.
        this.promocoesNoCarrinho.update((atual) => {
          const validas = Object.fromEntries(
            Object.entries(atual).filter(([, linha]) => lista.some((item) => item.id === linha.promocaoId)),
          );
          gravar(CHAVE_PROMOCOES, validas);
          return validas;
        });
      },
      error: () => {
        this.promocoesCarregadas = false;
        this.carregandoPromocoes.set(false);
      },
    });
  }

  /** Quantas vezes a promoção está na sacola (somando sabores diferentes). */
  quantidadePromocao(promocaoId: string): number {
    return Object.values(this.promocoesNoCarrinho())
      .filter((linha) => linha.promocaoId === promocaoId)
      .reduce((soma, linha) => soma + linha.quantidade, 0);
  }

  /** Promoção sem itens à escolha: uma linha só, o contador soma e tira. */
  alterarPromocao(promocaoId: string, delta: number): void {
    this.alterarLinhaPromocao(promocaoId, delta, { promocaoId, quantidade: 0, escolhas: [] });
  }

  /** Promoção com itens à escolha: cada combinação de sabores é uma linha da sacola. */
  adicionarPromocaoComEscolhas(promocaoId: string, escolhas: EscolhaPromocao[]): void {
    const chave = `${promocaoId}|${escolhas.map((escolha) => `${escolha.posicao}=${escolha.produtoIds.join(',')}`).join(';')}`;
    this.alterarLinhaPromocao(chave, 1, { promocaoId, quantidade: 0, escolhas });
  }

  private alterarLinhaPromocao(chave: string, delta: number, nova?: PromocaoNaSacola): void {
    this.promocoesNoCarrinho.update((atual) => {
      const linha = atual[chave] ?? nova;
      if (!linha) {
        return atual;
      }
      const quantidade = Math.min(Math.max(linha.quantidade + delta, 0), 20);
      const proximo: Record<string, PromocaoNaSacola> = { ...atual, [chave]: { ...linha, quantidade } };
      if (quantidade === 0) {
        delete proximo[chave];
      }
      gravar(CHAVE_PROMOCOES, proximo);
      return proximo;
    });
  }

  /** Sabores disponíveis de uma categoria, por nome. */
  opcoesDaCategoria(categoria: string | null): ProdutoApi[] {
    return this.produtosDisponiveis()
      .filter((produto) => produto.categoria === categoria)
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }

  /** "1x Pizza Calabresa M + 1x Refrigerante 2L", com os sabores escolhidos no lugar de "à escolha". */
  private resumoComEscolhas(promocao: Promocao, escolhas: EscolhaPromocao[]): string {
    if (escolhas.length === 0) {
      return resumoDaPromocao(promocao);
    }
    return promocao.itens
      .flatMap((item, posicao) => {
        const escolhidos = escolhas.find((escolha) => escolha.posicao === posicao)?.produtoIds;
        if (!item.generico || !escolhidos) {
          return [`${item.quantidade}x ${nomeDoItemDaPromocao(item)}`];
        }
        return escolhidos.map((id) => {
          const nome = this.produtosDisponiveis().find((produto) => produto.id === id)?.nome ?? 'Sabor escolhido';
          return `1x ${nomeDoItemDaPromocao({ ...item, nome, generico: false })}`;
        });
      })
      .join(' + ');
  }

  quantidade(chave: string): number {
    return this.carrinhoSinal()[chave] ?? 0;
  }

  adicionar(chave: string): void {
    this.alterarCarrinho(chave, 1);
  }

  remover(chave: string): void {
    this.alterarCarrinho(chave, -1);
  }

  adicionarPizza(montagem: Omit<PizzaMontada, 'id' | 'nomesSabores' | 'quantidade'>, quantidade = 1): void {
    const nomes = montagem.saboresIds.map(
      (id) => this.linhas().find((linha) => linha.produtoId === id && linha.tamanho === montagem.tamanho)?.nome ?? '',
    );
    const pizza: PizzaMontada = {
      ...montagem,
      id: novoId(),
      nomesSabores: nomes,
      quantidade,
    };
    this.pizzasSinal.update((lista) => {
      const proxima = [...lista, pizza];
      gravar(CHAVE_PIZZAS, proxima);
      return proxima;
    });
  }

  pizzaPorId(id: string): PizzaMontada | undefined {
    return this.pizzasSinal().find((pizza) => pizza.id === id);
  }

  calzonePorId(id: string): CalzoneMontado | undefined {
    return this.calzonesSinal().find((calzone) => calzone.id === id);
  }

  atualizarPizza(id: string, montagem: Omit<PizzaMontada, 'id' | 'nomesSabores' | 'quantidade'>): void {
    const nomes = montagem.saboresIds.map(
      (sabor) => this.linhas().find((linha) => linha.produtoId === sabor && linha.tamanho === montagem.tamanho)?.nome ?? '',
    );
    this.pizzasSinal.update((lista) => {
      const proxima = lista.map((pizza) => (pizza.id === id ? { ...pizza, ...montagem, nomesSabores: nomes } : pizza));
      gravar(CHAVE_PIZZAS, proxima);
      return proxima;
    });
  }

  atualizarCalzone(id: string, produtoId: string, observacao: string | null, quantidade?: number): void {
    this.calzonesSinal.update((lista) => {
      const proxima = lista.map((calzone) => (calzone.id === id ? { ...calzone, produtoId, observacao, quantidade: quantidade ?? calzone.quantidade } : calzone));
      gravar(CHAVE_CALZONES, proxima);
      return proxima;
    });
  }

  rotaDeEdicao(chave: string): string | null {
    const [tipo, id] = chave.split(':');
    if (tipo === 'pizza') {
      const pizza = this.pizzaPorId(id);
      // Pizza trocada por pontos não se altera: tira e troca de novo. Com só a borda de pontos,
      // os sabores mudam normalmente e a borda continua a mesma.
      if (pizza?.porPontos) {
        return null;
      }
      const sabor = pizza && this.linhas().find((linha) => linha.produtoId === pizza.saboresIds[0]);
      return pizza ? `${ROTAS.entrega.pizza(sabor?.tipoPizza ?? 'salgada')}?editar=${id}` : null;
    }
    if (tipo === 'calzone') {
      const calzone = this.calzonePorId(id);
      if (calzone?.porPontos) {
        return null;
      }
      const base = calzone && this.linhas().find((linha) => linha.produtoId === calzone.produtoId);
      return calzone ? `${ROTAS.entrega.calzone(base ? tipoDoCalzone(base.nome) : 'salgado')}?editar=${id}` : null;
    }
    return null;
  }

  private preencherNomesDasPizzas(): void {
    this.pizzasSinal.update((lista) => {
      const proxima = lista.map((pizza) => ({
        ...pizza,
        nomesSabores: pizza.saboresIds.map(
          (id) => this.linhas().find((linha) => linha.produtoId === id && linha.tamanho === pizza.tamanho)?.nome ?? '',
        ),
      }));
      gravar(CHAVE_PIZZAS, proxima);
      return proxima;
    });
  }

  repetirPedido(itens: ItemPedidoEntrega[]): void {
    if (this.linhas().length === 0) {
      this.carregarCardapio();
    }
    this.carregarPromocoes();
    const promocoesRepetidas = new Set<string>();
    for (const item of itens) {
      if (item.promocaoId) {
        // A promoção volta uma vez (se ainda estiver ativa); os itens dela não entram soltos.
        // Promoção com sabor à escolha não volta sozinha: o cliente escolhe de novo na página Promoções.
        const promocao = this.promocoes().find((atual) => atual.id === item.promocaoId);
        if (!promocoesRepetidas.has(item.promocaoId) && !promocao?.itens.some((atual) => atual.generico)) {
          promocoesRepetidas.add(item.promocaoId);
          this.alterarPromocao(item.promocaoId, 1);
        }
        continue;
      }
      for (let vez = 0; vez < item.quantidade; vez++) {
        if (item.tamanho && item.saboresIds?.length) {
          this.adicionarPizza({
            tamanho: item.tamanho,
            saboresIds: item.saboresIds,
            bordaId: item.bordaId ?? null,
            observacao: item.observacao ?? null,
          });
        } else if (item.produtoId && /calzone/i.test(item.categoria ?? '')) {
          this.adicionarCalzone(item.produtoId, item.observacao ?? null);
        } else if (item.produtoId) {
          this.adicionar(chaveItem(item.produtoId, null, null));
        }
      }
    }
  }

  alterarQuantidadeItem(chave: string, delta: number): void {
    if (chave.startsWith(PREFIXO_PROMOCAO)) {
      this.alterarLinhaPromocao(chave.slice(PREFIXO_PROMOCAO.length), delta);
      return;
    }
    const [tipo, id] = chave.split(':');
    if (tipo === 'pizza' && id) {
      this.alterarQuantidadePizza(id, delta);
      return;
    }
    if (tipo === 'calzone' && id) {
      this.calzonesSinal.update((lista) => {
        const proxima = lista
          .map((calzone) => (calzone.id === id ? { ...calzone, quantidade: calzone.quantidade + delta } : calzone))
          .filter((calzone) => calzone.quantidade > 0);
        gravar(CHAVE_CALZONES, proxima);
        return proxima;
      });
      return;
    }
    this.alterarCarrinho(chave, delta);
  }

  removerItem(chave: string): void {
    if (chave.startsWith(PREFIXO_PROMOCAO)) {
      this.alterarLinhaPromocao(chave.slice(PREFIXO_PROMOCAO.length), -20);
      return;
    }
    const [tipo, id] = chave.split(':');
    if (tipo === 'pizza' && id) {
      this.pizzasSinal.update((lista) => {
        const proxima = lista.filter((pizza) => pizza.id !== id);
        gravar(CHAVE_PIZZAS, proxima);
        return proxima;
      });
      return;
    }
    if (tipo === 'calzone' && id) {
      this.calzonesSinal.update((lista) => {
        const proxima = lista.filter((calzone) => calzone.id !== id);
        gravar(CHAVE_CALZONES, proxima);
        return proxima;
      });
      return;
    }
    this.carrinhoSinal.update((atual) => {
      const proximo = { ...atual };
      delete proximo[chave];
      gravar(CHAVE_CARRINHO, proximo);
      return proximo;
    });
  }

  alterarQuantidadePizza(id: string, delta: number): void {
    this.pizzasSinal.update((lista) => {
      const proxima = lista
        .map((pizza) => (pizza.id === id ? { ...pizza, quantidade: pizza.quantidade + delta } : pizza))
        .filter((pizza) => pizza.quantidade > 0);
      gravar(CHAVE_PIZZAS, proxima);
      return proxima;
    });
  }

  escolherBorda(bordaId: string | null): void {
    this.bordaSelecionada.set(bordaId);
  }

  readonly bordaSelecionada = signal<string | null>(null);

  carregarCardapio(): void {
    // Várias telas pedem o cardápio ao abrir: uma requisição só por vez.
    if (this.carregandoCardapio()) {
      return;
    }
    this.carregandoCardapio.set(true);
    this.erroCardapio.set(false);
    this.http.get<ProdutoApi[]>(API.produtos.base).subscribe({
      next: (produtos) => {
        this.linhas.set(linhasDoCardapio(produtos));
        this.produtosDisponiveis.set(produtos.filter((produto) => produto.disponivel));
        this.bordas.set(bordasDoCardapio(produtos));
        this.preencherNomesDasPizzas();
        this.carregandoCardapio.set(false);
        this.descartarItensIndisponiveis();
      },
      error: () => {
        this.erroCardapio.set(true);
        this.carregandoCardapio.set(false);
      },
    });
  }

  /** Entra com o telefone da conta do cliente e abre a sessão. */
  entrar(telefone: string): Observable<void> {
    return this.http.post<TokenResposta>(API.auth.clienteEntrar, { telefone: digitos(telefone) }).pipe(
      tap((resposta) => this.guardarSessao(resposta.token, { nome: nomeDoToken(resposta.token) ?? 'Cliente', telefone: digitos(telefone) })),
      map(() => undefined),
    );
  }

  cadastrar(nome: string, telefone: string): Observable<void> {
    return this.http
      .post<TokenResposta>(API.auth.clienteCadastrar, { nome: nome.trim(), telefone: digitos(telefone) })
      .pipe(
        tap((resposta) => this.guardarSessao(resposta.token, { nome: nome.trim(), telefone: digitos(telefone) })),
        map(() => undefined),
      );
  }

  sair(): void {
    this.cliente.set(null);
    this.pontos.set(null);
    this.pedidos.set(null);
    try {
      localStorage.removeItem(CHAVE_CLIENTE);
      localStorage.removeItem(CHAVE_TOKEN);
    } catch {
    }
  }

  criarPedido(
    endereco: EnderecoEntrega | null,
    pagamento: FormaPagamentoEntrega,
    observacao: string,
    trocoPara: number | null = null,
    cartaoNaEntrega = false,
  ): Observable<PedidoEntrega> {
    const corpo = {
      trocoPara,
      cartaoNaEntrega: pagamento === 'CARTAO' && cartaoNaEntrega,
      promocoes: this.itens()
        .filter((item) => item.promocaoId)
        .map((item) => ({ promocaoId: item.promocaoId, quantidade: item.quantidade, escolhas: item.escolhas ?? [] })),
      // Item de pontos vai uma unidade por vez (a troca vale para uma unidade).
      itens: this.itens()
        .filter((item) => !item.promocaoId)
        .flatMap((item) =>
          item.porPontos
            ? Array.from({ length: item.quantidade }, () => this.itemDoPedido(item, 1))
            : [this.itemDoPedido(item, item.quantidade)],
        ),
      endereco: endereco
        ? {
            rua: endereco.rua.trim(),
            numero: endereco.numero.trim(),
            bairro: endereco.bairro.trim(),
            complemento: endereco.complemento.trim() || null,
          }
        : null,
      retirada: endereco === null,
      pagamento,
      observacao: observacao.trim() || null,
    };
    return this.http
      .post<PedidoEntrega>(API.entrega.pedidos, corpo, { headers: this.cabecalhos() })
      .pipe(
        tap((pedido) => {
          this.recemEnviado = pedido;
          this.limparCarrinho();
          this.carregarPontos();
        }),
        catchError((erro: HttpErrorResponse) => this.tratarErro(erro)),
      );
  }

  /** Devolve o pedido só se ele acabou de ser enviado, e esquece: recarregar ou voltar não confirma de novo. */
  consumirRecemEnviado(id: string): PedidoEntrega | null {
    const pedido = this.recemEnviado?.id === id ? this.recemEnviado : null;
    this.recemEnviado = null;
    return pedido;
  }

  private itemDoPedido(item: ItemCarrinho, quantidade: number) {
    return {
      produtoId: item.produtoId,
      quantidade,
      tamanho: item.tamanho,
      sabores: item.saboresIds ?? (item.tamanho ? [item.produtoId] : null),
      bordaId: item.bordaId,
      observacao: item.observacao,
      pontos: item.porPontos,
      bordaPontos: !item.porPontos && item.pontosBorda !== null,
    };
  }

  listarPedidos(): Observable<PedidoEntrega[]> {
    return this.http
      .get<PedidoEntrega[]>(API.entrega.pedidos, { headers: this.cabecalhos() })
      .pipe(catchError((erro: HttpErrorResponse) => this.tratarErro(erro)));
  }

  /** Mantém a lista em dia com o que a tela do pedido recebeu (status novo, cancelamento, pedido recém-enviado). */
  guardarPedido(pedido: PedidoEntrega): void {
    this.pedidos.update((lista) => {
      if (!lista) {
        return lista;
      }
      return lista.some((atual) => atual.id === pedido.id)
        ? lista.map((atual) => (atual.id === pedido.id ? pedido : atual))
        : [pedido, ...lista];
    });
  }

  buscarPedido(id: string): Observable<PedidoEntrega> {
    return this.http
      .get<PedidoEntrega>(API.entrega.pedido(id), { headers: this.cabecalhos() })
      .pipe(catchError((erro: HttpErrorResponse) => this.tratarErro(erro)));
  }

  cancelarPedido(id: string): Observable<unknown> {
    return this.http
      .patch(API.entrega.cancelarPedido(id), {}, { headers: this.cabecalhos() })
      .pipe(catchError((erro: HttpErrorResponse) => this.tratarErro(erro)));
  }

  private tratarErro(erro: HttpErrorResponse): Observable<never> {
    if (erro.status === 401) {
      this.sair();
    }
    return throwError(() => erro);
  }

  private guardarSessao(token: string, cliente: ClienteEntrega): void {
    try {
      localStorage.setItem(CHAVE_TOKEN, token);
    } catch {
    }
    this.cliente.set(cliente);
    gravar(CHAVE_CLIENTE, cliente);
  }

  private cabecalhos(): HttpHeaders {
    const token = lerToken();
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }

  private descartarItensIndisponiveis(): void {
    const validos = new Set(this.itens().map((item) => item.chave));
    this.carregarPromocoes();
    this.carrinhoSinal.update((atual) => {
      const limpo = Object.fromEntries(Object.entries(atual).filter(([chave]) => validos.has(chave)));
      gravar(CHAVE_CARRINHO, limpo);
      return limpo;
    });
    this.pizzasSinal.update((lista) => {
      const saboresValidos = new Set(this.linhas().map((linha) => `${linha.produtoId}|${linha.tamanho}`));
      const limpa = lista.filter((pizza) =>
        pizza.saboresIds.every((id) => saboresValidos.has(`${id}|${pizza.tamanho}`)),
      );
      gravar(CHAVE_PIZZAS, limpa);
      return limpa;
    });
  }

  private limparCarrinho(): void {
    this.carrinhoSinal.set({});
    this.pizzasSinal.set([]);
    this.calzonesSinal.set([]);
    this.promocoesNoCarrinho.set({});
    gravar(CHAVE_PROMOCOES, {});
    gravar(CHAVE_CALZONES, []);
    gravar(CHAVE_CARRINHO, {});
    gravar(CHAVE_PIZZAS, []);
  }

  private alterarCarrinho(chave: string, delta: number): void {
    this.carrinhoSinal.update((atual) => {
      const nova = Math.max((atual[chave] ?? 0) + delta, 0);
      const proximo: Record<string, number> = { ...atual, [chave]: nova };
      if (nova === 0) {
        delete proximo[chave];
      }
      gravar(CHAVE_CARRINHO, proximo);
      return proximo;
    });
  }
}

function lerToken(): string | null {
  try {
    const valor = localStorage.getItem(CHAVE_TOKEN);
    if (!valor) {
      return null;
    }
    return valor.startsWith('"') ? (JSON.parse(valor) as string) : valor;
  } catch {
    return null;
  }
}

/**
 * Cliente da sessão guardada, só se o token ainda vale. Com o token vencido a sessão é apagada
 * antes da tela abrir, para o app não mostrar a conta e sair logo depois.
 */
function clienteSalvo(): ClienteEntrega | null {
  const cliente = ler<ClienteEntrega | null>(CHAVE_CLIENTE, null);
  if (!cliente) {
    return null;
  }
  const token = lerToken();
  if (token && !tokenVencido(token)) {
    return cliente;
  }
  try {
    localStorage.removeItem(CHAVE_CLIENTE);
    localStorage.removeItem(CHAVE_TOKEN);
  } catch {
  }
  return null;
}

function tokenVencido(token: string): boolean {
  try {
    const parte = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const exp = (JSON.parse(atob(parte)) as { exp?: unknown }).exp;
    return typeof exp === 'number' && exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

function nomeDoToken(token: string): string | null {
  try {
    const parte = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      [...atob(parte)].map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''),
    );
    const nome = (JSON.parse(json) as { nome?: unknown }).nome;
    return typeof nome === 'string' && nome.trim() ? nome.trim() : null;
  } catch {
    return null;
  }
}

function novoId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function digitos(valor: string): string {
  return valor.replace(/\D/g, '');
}
