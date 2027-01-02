import { ROTAS } from '../../../core/config/caminhos';
import { AvisosPushService } from '../../../core/notificacoes/avisos-push.service';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowLeft,
  lucideBanknote,
  lucideCheck,
  lucideClipboardList,
  lucideClock,
  lucideCreditCard,
  lucideMinus,
  lucidePlus,
  lucideSearch,
  lucidePrinter,
  lucideReceipt,
  lucideSend,
  lucideUser,
  lucideUsers,
} from '@ng-icons/lucide';
import { switchMap } from 'rxjs';
import { MoedaPipe } from '../../../shared/moeda.pipe';
import { ContadorQuantidadeComponent } from '../../../shared/contador-quantidade/contador-quantidade.component';
import { SelectComponent } from '../../../shared/admin-ui/select.component';
import { CampoBuscaComponent } from '../../../shared/escolha/campo-busca.component';
import { SeletorTamanhoComponent } from '../../../shared/escolha/seletor-tamanho.component';
import { CabecalhoInternoComponent } from '../../../shared/cabecalho-interno/cabecalho-interno.component';
import { AuthService } from '../../../core/auth/auth.service';
import { SnackbarService } from '../../../shared/snackbar/snackbar.service';
import { ModalComponent } from '../../../shared/admin-ui/modal.component';
import { iconePix } from '../../../shared/icones/icone-pix';
import { DadosPreConta, imprimirHtml, montarPreConta, tipoDoItem } from './pre-conta';
import { carregarLogoRaster, LogoRaster, montarPreContaEscPos } from './pre-conta-escpos';
import { ImpressoraBluetoothService } from '../../../shared/impressora/impressora-bluetooth.service';
import { Mesa } from '../mesas/mesa';
import { MesasService } from '../mesas/mesas.service';
import { ComandaDetalhes } from './comanda';
import { ComandaService, FormaPagamento } from './comanda.service';
import { PedidoService } from './pedido.service';
import { ItemPedidoRequest, Produto, TamanhoPizza } from './produto';
import { ProdutoService } from './produto.service';

interface LinhaCardapio {
  chave: string;
  produtoId: string;
  nome: string;
  descricao: string | null;
  categoria: string;
  tamanho: TamanhoPizza | null;
  rotulo: string;
  preco: number;
  geloELimao: boolean;
}

interface GrupoCardapio {
  titulo: string;
  linhas: LinhaCardapio[];
}

const ORDEM_GRUPOS = ['Pizza', 'Calzone', 'Bebidas', 'Outros'];

const TIPO_INICIAL = ORDEM_GRUPOS[0];

const MAXIMO_SABORES = 2;

/** Cada envio para a cozinha tem no máximo esta quantidade de pizzas e calzones; o resto vai em outro envio. */
const MAXIMO_PIZZAS_CALZONES_POR_PEDIDO = 2;

const ROTULOS_TAMANHO: Record<TamanhoPizza, string> = { MEDIA: 'Média', GRANDE: 'Grande' };

export interface PizzaMontada {
  id: string;
  tamanho: TamanhoPizza;
  saboresIds: string[];
  nomes: string[];
  observacao: string | null;
  borda: BordaMontada | null;
  preco: number;
}

export interface BordaMontada {
  id: string;
  nome: string;
  preco: number;
}

function grupoDe(categoria: string): string {
  const minuscula = categoria.toLowerCase();
  if (minuscula.startsWith('pizza') && minuscula.includes('doce')) {
    return 'Pizza';
  }
  if (minuscula.startsWith('pizza')) {
    return 'Pizza';
  }
  if (minuscula.startsWith('borda')) {
    return 'Bordas';
  }
  if (minuscula.startsWith('calzone')) {
    return 'Calzone';
  }
  if (minuscula.startsWith('beb')) {
    return 'Bebidas';
  }
  return 'Outros';
}

function ehPizza(grupo: string): boolean {
  return grupo === 'Pizza';
}

/** Pizzas iguais (mesmo tamanho, sabores e borda) são o mesmo item do pedido. */
function chavePizza(pizza: PizzaMontada): string {
  return `p:${pizza.tamanho}:${[...pizza.saboresIds].sort().join(',')}:${pizza.borda?.id ?? ''}`;
}

function linhasDe(produto: Produto): LinhaCardapio[] {
  const grupo = grupoDe(produto.categoria);
  const base = { produtoId: produto.id, nome: produto.nome, descricao: produto.descricao, categoria: grupo };
  if (ehPizza(grupo)) {
    return [];
  }
  return [
    { ...base, chave: produto.id, tamanho: null, rotulo: '', preco: produto.preco ?? 0, geloELimao: aceitaGeloELimao(produto) },
  ];
}

/** Gelo e limão só são oferecidos para Coca e Água mineral com gás. */
function aceitaGeloELimao(produto: Produto): boolean {
  const nome = produto.nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return nome.includes('coca') || nome.includes('agua mineral com gas');
}

function agruparPorCategoria(linhas: LinhaCardapio[]): GrupoCardapio[] {
  return ORDEM_GRUPOS
    .map((titulo) => ({ titulo, linhas: linhas.filter((linha) => linha.categoria === titulo) }))
    .filter((grupo) => grupo.linhas.length > 0);
}

export const MENSAGEM_ERRO_CARREGAR_COMANDA ='Não foi possível carregar a comanda. Tente novamente.';
export const MENSAGEM_ERRO_CARREGAR_CARDAPIO = 'Não foi possível carregar o cardápio. Tente novamente.';
export const MENSAGEM_ERRO_ENVIAR_PEDIDO = 'Não foi possível enviar o pedido. Tente novamente.';
export const MENSAGEM_ERRO_FECHAR_COMANDA = 'Não foi possível fechar a comanda. Tente novamente.';

@Component({
  selector: 'app-gerenciamento-comanda',
  imports: [RouterLink, ReactiveFormsModule, NgIcon, MoedaPipe, SelectComponent, SeletorTamanhoComponent, CampoBuscaComponent, CabecalhoInternoComponent, ModalComponent, ContadorQuantidadeComponent],
  viewProviders: [
    provideIcons({
      lucideUsers,
      lucideArrowLeft,
      lucideBanknote,
      lucideCheck,
      lucideClipboardList,
      lucideClock,
      lucideCreditCard,
      lucideMinus,
      iconePix,
      lucidePlus,
      lucideSearch,
      lucidePrinter,
      lucideReceipt,
      lucideSend,
      lucideUser,
    }),
  ],
  templateUrl: './gerenciamento-comanda.component.html',
  styleUrl: './gerenciamento-comanda.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GerenciamentoComandaComponent {
  private readonly comandaService = inject(ComandaService);
  private readonly produtoService = inject(ProdutoService);
  private readonly pedidoService = inject(PedidoService);
  private readonly mesasService = inject(MesasService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** Rota da área de mesas: dentro do admin fica em /admin/garcom para manter o menu lateral. */
  protected readonly baseMesas = this.router.url.startsWith(ROTAS.admin) ? ROTAS.admin + '/garcom' : '/garcom';
  /** Dentro do admin o menu lateral já cuida do topo, então o cabeçalho do garçom não aparece. */
  private readonly auth = inject(AuthService);
  private readonly avisos = inject(AvisosPushService);
  private readonly snackbar = inject(SnackbarService);
  private readonly impressora = inject(ImpressoraBluetoothService);
  /** Logo já em preto e branco para a impressora Bluetooth: carrega ao abrir a tela, para a impressão sair na hora. */
  private logoImpressora: Promise<LogoRaster | null> | null = this.impressora.disponivel ? carregarLogoRaster() : null;
  protected readonly ehAdmin =
    this.auth.perfilAtual() === 'ADMIN' && this.router.url.startsWith(ROTAS.admin);
  protected readonly mesa = signal<Mesa | null>(null);
  protected readonly tituloMesa = computed(() => {
    const numero = this.mesa()?.numero;
    return numero === undefined ? 'Comanda' : `Mesa ${String(numero).padStart(2, '0')}`;
  });
  protected readonly comanda = signal<ComandaDetalhes | null>(null);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly cardapioAberto = signal(false);
  protected readonly resumoAberto = signal(false);
  protected readonly fechando = signal(false);
  protected readonly observacao = new FormControl('', { nonNullable: true });
  protected readonly formaPagamento = signal<FormaPagamento | null>(null);
  protected readonly formasPagamento: { valor: FormaPagamento; rotulo: string; icone: string }[] = [
    { valor: 'PIX', rotulo: 'Pix', icone: 'iconePix' },
    { valor: 'CARTAO', rotulo: 'Cartão', icone: 'lucideCreditCard' },
    { valor: 'EM_ABERTO', rotulo: 'Em aberto', icone: 'lucideClock' },
    { valor: 'DINHEIRO', rotulo: 'Dinheiro', icone: 'lucideBanknote' },
  ];
  protected readonly cardapio = signal<Produto[]>([]);
  protected readonly quantidades = signal<Record<string, number>>({});
  protected readonly enviando = signal(false);
  protected readonly erroPedido = signal<string | null>(null);
  protected readonly linhasCardapio = computed<LinhaCardapio[]>(() => this.cardapio().flatMap(linhasDe));
  protected readonly grupos = computed<GrupoCardapio[]>(() => agruparPorCategoria(this.linhasCardapio()));
  protected readonly tipoSelecionado = signal(TIPO_INICIAL);
  protected readonly opcoesTipo = computed(() => ORDEM_GRUPOS.map((titulo) => ({ valor: titulo, rotulo: titulo })));
  protected readonly grupoAtual = computed(
    () => this.grupos().find((grupo) => grupo.titulo === this.tipoSelecionado()) ?? null,
  );

  protected escolherTipo(valor: string): void {
    this.tipoSelecionado.set(valor);
  }

  protected escolherTamanhoMontagem(tamanho: TamanhoPizza): void {
    this.tamanhoMontagem.set(tamanho);
  }

  protected alternarSabor(id: string): void {
    this.saboresEscolhidos.update((atuais) => {
      if (atuais.includes(id)) {
        return atuais.filter((atual) => atual !== id);
      }
      return atuais.length < MAXIMO_SABORES ? [...atuais, id] : atuais;
    });
  }

  protected selecionado(id: string): boolean {
    return this.saboresEscolhidos().includes(id);
  }

  protected bloqueado(id: string): boolean {
    return !this.selecionado(id) && this.saboresEscolhidos().length >= MAXIMO_SABORES;
  }

  protected precoDoTamanho(produto: Produto): number {
    return (this.tamanhoMontagem() === 'GRANDE' ? produto.precoGrande : produto.precoMedia) ?? 0;
  }

  protected alternarOpcaoBebida(produtoId: string, opcao: 'gelo' | 'limao', marcado: boolean): void {
    this.opcoesBebida.update((atuais) => {
      const atual = atuais[produtoId] ?? { gelo: false, limao: false };
      return { ...atuais, [produtoId]: { ...atual, [opcao]: marcado } };
    });
  }

  protected opcaoBebidaMarcada(produtoId: string, opcao: 'gelo' | 'limao'): boolean {
    return this.opcoesBebida()[produtoId]?.[opcao] ?? false;
  }

  private observacaoDaBebida(produtoId: string): string | null {
    const opcoes = this.opcoesBebida()[produtoId];
    const partes = [opcoes?.gelo ? 'com gelo' : null, opcoes?.limao ? 'com limão' : null].filter(Boolean);
    return partes.length ? partes.join(', ') : null;
  }

  protected alternarBordaMarcada(marcada: boolean): void {
    this.bordaMarcada.set(marcada);
    if (!marcada) {
      this.bordaEscolhidaId.set(null);
    }
  }

  protected escolherBorda(id: string): void {
    this.bordaEscolhidaId.set(id);
  }

  protected montarPizza(): void {
    const saboresIds = this.saboresEscolhidos();
    const borda = this.bordaSelecionada();
    if (saboresIds.length === 0 || (this.bordaMarcada() && !borda)) {
      return;
    }
    const pizza: PizzaMontada = {
      id: crypto.randomUUID(),
      tamanho: this.tamanhoMontagem(),
      saboresIds,
      nomes: saboresIds.map((id) => this.saboresDisponiveis().find((sabor) => sabor.id === id)?.nome ?? ''),
      observacao: this.observacaoPizza().trim() || null,
      borda: borda ? { id: borda.id, nome: borda.nome, preco: this.precoDaBorda(borda) } : null,
      preco: this.precoDaPizza(saboresIds, this.tamanhoMontagem()) + (borda ? this.precoDaBorda(borda) : 0),
    };
    if (this.bloqueiaItem(chavePizza(pizza))) {
      return;
    }
    this.pizzasMontadas.update((lista) => [...lista, pizza]);
    this.saboresEscolhidos.set([]);
    this.buscaSabor.set('');
    this.observacaoPizza.set('');
    this.bordaMarcada.set(false);
    this.bordaEscolhidaId.set(null);
  }

  protected removerPizza(id: string): void {
    this.pizzasMontadas.update((lista) => lista.filter((pizza) => pizza.id !== id));
  }

  private precoDaPizza(saboresIds: string[], tamanho: TamanhoPizza): number {
    const precos = saboresIds.map((id) => {
      const produto = this.cardapio().find((p) => p.id === id);
      return (tamanho === 'GRANDE' ? produto?.precoGrande : produto?.precoMedia) ?? 0;
    });
    return precos.length ? Math.max(...precos) : 0;
  }
  protected readonly tamanhoMontagem = signal<TamanhoPizza>('MEDIA');
  protected readonly saboresEscolhidos = signal<string[]>([]);
  protected readonly buscaSabor = signal('');
  protected readonly observacaoPizza = signal('');
  protected readonly opcoesBebida = signal<Record<string, { gelo: boolean; limao: boolean }>>({});
  protected readonly bordaMarcada = signal(false);
  protected readonly bordaEscolhidaId = signal<string | null>(null);
  protected readonly bordasDisponiveis = computed(() =>
    this.cardapio().filter((produto) => grupoDe(produto.categoria) === 'Bordas'),
  );
  protected readonly bordaSelecionada = computed(() => {
    if (!this.bordaMarcada()) {
      return null;
    }
    return this.bordasDisponiveis().find((borda) => borda.id === this.bordaEscolhidaId()) ?? null;
  });
  protected readonly pizzasMontadas = signal<PizzaMontada[]>([]);
  protected readonly ehTipoPizza = computed(() => ehPizza(this.tipoSelecionado()));
  protected readonly saboresDisponiveis = computed(() =>
    this.cardapio().filter((produto) => ehPizza(grupoDe(produto.categoria))),
  );
  protected readonly saboresFiltrados = computed(() => {
    const termo = this.buscaSabor().trim().toLowerCase();
    return this.saboresDisponiveis().filter((sabor) => sabor.nome.toLowerCase().includes(termo));
  });

  protected precoDaBorda(borda: Produto): number {
    return borda.preco ?? 0;
  }
  protected readonly itensDoPedido = computed<ItemPedidoRequest[]>(() => [
    ...this.linhasCardapio()
      .filter((linha) => this.quantidadeDe(linha.chave) > 0)
      .map((linha) => ({
        produtoId: linha.produtoId,
        quantidade: this.quantidadeDe(linha.chave),
        tamanho: null,
        sabores: null,
        observacao: this.observacaoDaBebida(linha.produtoId),
        bordaId: null,
      })),
    ...this.pizzasMontadas().map((pizza) => ({
      produtoId: pizza.saboresIds[0],
      quantidade: 1,
      tamanho: pizza.tamanho,
      sabores: pizza.saboresIds,
      observacao: pizza.observacao,
      bordaId: pizza.borda?.id ?? null,
    })),
  ]);
  protected readonly semItens = computed(() => (this.comanda()?.itens.length ?? 0) === 0);

  /** Pessoas na divisão da conta (de 2 a 20). */
  protected readonly pessoas = signal(4);

  protected readonly tipoDoItem = tipoDoItem;

  /**
   * Imprime o recibo da mesa. No Android vai direto para a impressora Bluetooth (na primeira
   * vez o celular mostra a lista para escolher); no iPhone abre a janela de impressão.
   */
  protected async imprimirPreConta(): Promise<void> {
    const comanda = this.comanda();
    if (!comanda || comanda.itens.length === 0) {
      return;
    }
    const dados: DadosPreConta = {
      mesa: this.tituloMesa(),
      itens: comanda.itens,
      total: comanda.valorTotal,
      pessoas: this.pessoas(),
      emitidaEm: new Date(),
      logoUrl: `${location.origin}/logo-pede-pizza.png`,
    };
    if (!this.impressora.disponivel) {
      imprimirHtml(montarPreConta(dados));
      return;
    }
    try {
      this.logoImpressora ??= carregarLogoRaster();
      await this.impressora.imprimir(montarPreContaEscPos(dados, await this.logoImpressora));
      this.snackbar.mostrar('Recibo enviado para a impressora.');
    } catch (erro) {
      // Fechou a lista sem escolher: não é erro.
      if ((erro as { name?: string })?.name !== 'NotFoundError') {
        this.snackbar.mostrar('Não foi possível imprimir. Confira se a impressora está ligada e tente de novo.');
      }
    }
  }

  /** Selo do item: âmbar enquanto está na cozinha, vinho claro quando pronto, sálvia quando entregue. */
  protected statusDoItem(status: string | null | undefined): { texto: string; classe: string } | null {
    switch (status) {
      case 'REGISTRADO':
      case 'EM_PREPARO':
      case 'NO_FORNO':
        return { texto: 'Na cozinha', classe: 'cozinha' };
      case 'PRONTO':
        return { texto: 'Pronto para servir', classe: 'pronto' };
      case 'ENTREGUE':
        return { texto: 'Entregue', classe: 'entregue' };
      case 'CANCELADO':
        return { texto: 'Cancelado', classe: 'cancelado' };
      default:
        return null;
    }
  }
  protected readonly quantidadeItens = computed(() =>
    (this.comanda()?.itens ?? []).reduce((total, item) => total + item.quantidade, 0),
  );
  protected readonly dataHora = (() => {
    const agora = new Date();
    const meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    const dia = String(agora.getDate()).padStart(2, '0');
    const hora = String(agora.getHours()).padStart(2, '0');
    const minuto = String(agora.getMinutes()).padStart(2, '0');
    return `${dia} ${meses[agora.getMonth()]} · ${hora}:${minuto}`;
  })();

  constructor() {
    const mesaId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
    this.mesasService
      .listar()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((mesas) => this.mesa.set(mesas.find((m) => m.id === mesaId) ?? null));
    this.produtoService
      .listarDisponiveis()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (produtos) => this.cardapio.set(produtos),
        error: () => this.erroPedido.set(MENSAGEM_ERRO_CARREGAR_CARDAPIO),
      });
    inject(ActivatedRoute)
      .paramMap.pipe(
        switchMap((params) => this.comandaService.buscarAbertaDaMesa(params.get('id') ?? '')),
        switchMap((aberta) => this.comandaService.buscarPorId(aberta.id)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (detalhes) => {
          this.comanda.set(detalhes);
          this.carregando.set(false);
        },
        error: () => {
          this.erro.set(MENSAGEM_ERRO_CARREGAR_COMANDA);
          this.carregando.set(false);
        },
      });
  }

  protected quantidadeDe(produtoId: string): number {
    return this.quantidades()[produtoId] ?? 0;
  }

  protected adicionar(produtoId: string): void {
    const produto = this.cardapio().find((p) => p.id === produtoId);
    if (produto && grupoDe(produto.categoria) === 'Calzone' && this.bloqueiaItem(`c:${produtoId}`)) {
      return;
    }
    this.quantidades.update((atual) => ({ ...atual, [produtoId]: (atual[produtoId] ?? 0) + 1 }));
  }

  /** Itens diferentes que ainda não foram enviados para a cozinha; unidades iguais contam como um só item. */
  protected readonly itensDistintosDoPedido = computed(() => {
    const chaves = new Set<string>();
    for (const linha of this.linhasCardapio()) {
      if (linha.categoria === 'Calzone' && this.quantidadeDe(linha.chave) > 0) {
        chaves.add(`c:${linha.produtoId}`);
      }
    }
    for (const pizza of this.pizzasMontadas()) {
      chaves.add(chavePizza(pizza));
    }
    return chaves;
  });

  /** Calzones, bebidas e outros itens com quantidade no pedido (as pizzas montadas ficam em pizzasMontadas). */
  protected readonly linhasSelecionadas = computed(() =>
    this.linhasCardapio().filter((linha) => this.quantidadeDe(linha.chave) > 0),
  );

  protected readonly itensSelecionados = computed(
    () => this.pizzasMontadas().length > 0 || this.linhasSelecionadas().length > 0,
  );

  /** Popup de limite, aberto só quando a pessoa tenta adicionar um item que passa do limite. */
  protected readonly avisoLimiteAberto = signal(false);

  protected fecharAvisoLimite(): void {
    this.avisoLimiteAberto.set(false);
  }

  /** Um terceiro item diferente não entra no pedido; repetir um item já presente continua liberado. */
  private bloqueiaItem(chave: string): boolean {
    const chaves = this.itensDistintosDoPedido();
    const bloqueado = !chaves.has(chave) && chaves.size >= MAXIMO_PIZZAS_CALZONES_POR_PEDIDO;
    if (bloqueado) {
      this.avisoLimiteAberto.set(true);
    }
    return bloqueado;
  }

  protected remover(produtoId: string): void {
    this.quantidades.update((atual) => ({ ...atual, [produtoId]: Math.max((atual[produtoId] ?? 0) - 1, 0) }));
  }

  protected alternarCardapio(): void {
    this.cardapioAberto.update((aberto) => !aberto);
  }

  protected enviarPedido(): void {
    const comanda = this.comanda();
    if (!comanda || this.itensDoPedido().length === 0) {
      return;
    }
    this.enviando.set(true);
    this.erroPedido.set(null);
    this.pedidoService
      .criar(comanda.id, this.itensDoPedido())
      .pipe(switchMap(() => this.comandaService.buscarPorId(comanda.id)))
      .subscribe({
        next: (detalhes) => {
          this.comanda.set(detalhes);
          this.quantidades.set({});
          this.opcoesBebida.set({});
          this.pizzasMontadas.set([]);
          this.enviando.set(false);
          this.snackbar.mostrar('Pedido enviado para a cozinha.');
        },
        error: () => {
          this.enviando.set(false);
          this.erroPedido.set(MENSAGEM_ERRO_ENVIAR_PEDIDO);
        },
      });
  }

  protected sair(): void {
    void this.avisos.desativar();
    this.auth.sair();
    void this.router.navigateByUrl(ROTAS.login);
  }

  protected abrirResumo(): void {
    this.erro.set(null);
    this.resumoAberto.set(true);
  }

  protected cancelarResumo(): void {
    this.resumoAberto.set(false);
  }

  protected escolherForma(forma: FormaPagamento): void {
    this.formaPagamento.set(forma);
  }

  protected confirmarFechamento(): void {
    const comanda = this.comanda();
    const forma = this.formaPagamento();
    if (!comanda || !forma) {
      return;
    }
    this.fechando.set(true);
    this.erro.set(null);
    this.comandaService.fechar(comanda.id, this.observacao.value.trim(), forma).subscribe({
      next: () => {
        this.snackbar.mostrar('Comanda fechada com sucesso.');
        this.router.navigate([this.baseMesas]);
      },
      error: () => {
        this.fechando.set(false);
        this.snackbar.mostrar(MENSAGEM_ERRO_FECHAR_COMANDA);
      },
    });
  }
}
