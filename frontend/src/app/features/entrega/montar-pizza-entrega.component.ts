import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ROTAS } from '../../core/config/caminhos';
import { BarraAcaoComponent } from '../../shared/barra-acao/barra-acao.component';
import { BarraAdicionarComponent } from '../../shared/barra-acao/barra-adicionar.component';
import { CampoObservacaoComponent } from '../../shared/campo-observacao/campo-observacao.component';
import { BolinhaComponent } from '../../shared/escolha/bolinha.component';
import { FaixaEscolhaComponent } from '../../shared/escolha/faixa-escolha.component';
import { ListaOpcoesComponent, OpcaoLista } from '../../shared/escolha/lista-opcoes.component';
import { SimNaoComponent } from '../../shared/sim-nao/sim-nao.component';
import { TituloPaginaComponent } from '../../shared/titulo-pagina/titulo-pagina.component';
import { semAcento } from '../../shared/util/texto';
import { LinhaCardapio, TamanhoEntrega, TipoPizzaEntrega } from './dados';
import { SnackbarService } from '../../shared/snackbar/snackbar.service';
import { EntregaService } from './entrega.service';

@Component({
  selector: 'app-montar-pizza-entrega',
  imports: [
    BarraAcaoComponent,
    BarraAdicionarComponent,
    BolinhaComponent,
    CampoObservacaoComponent,
    FaixaEscolhaComponent,
    ListaOpcoesComponent,
    SimNaoComponent,
    TituloPaginaComponent,
  ],
  template: `
    <app-titulo-pagina [comLinha]="true" [fixo]="true" [comFechar]="true" (fechar)="fechar()">{{ titulo }}</app-titulo-pagina>

    <div class="montador">
      @if (!tamanhoDePontos) {
      <span class="titulo-tamanho"><span class="titulo-serifa">Qual tamanho combina com sua fome?</span></span>
      <div class="tamanhos" role="radiogroup" aria-label="Tamanho da pizza" aria-required="true">
        @for (opcao of tamanhos; track opcao.valor) {
          @let ativo = tamanho() === opcao.valor;
          <button type="button" role="radio" class="tamanho" [class.ativo]="ativo" [attr.aria-checked]="ativo" (click)="escolherTamanho(opcao.valor)">
            <svg class="fatias" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              @for (corte of opcao.cortes; track $index) {
                <line x1="12" y1="12" [attr.x2]="corte.x" [attr.y2]="corte.y" />
              }
            </svg>
            <span class="nome-tamanho">{{ opcao.nome }}</span>
            <small>{{ opcao.fatias }} fatias</small>
            <app-bolinha class="marca-tamanho" [marcada]="ativo" />
          </button>
        }
      </div>
      }

      <section class="secao-escolha">
        <app-faixa-escolha
          titulo="Escolha os sabores"
          subtitulo="Escolha 1 ou 2 opções"
          placeholderBusca="Buscar sabor pelo nome"
          [escolhidos]="saboresIds().length"
          [maximo]="2"
          [(busca)]="buscaSabor"
        />
        <app-lista-opcoes
          [opcoes]="sabores()"
          [selecionados]="saboresIds()"
          [limite]="2"
          textoVazio="Nenhum sabor encontrado."
          (escolher)="alternarSabor($event)"
        />
      </section>

      <div #depoisDosSabores class="depois-dos-sabores"></div>

      <!-- Na troca por pontos a borda é outro item do cardápio de pontos. -->
      @if (servico.bordas().length > 0 && !tamanhoDePontos && !bordaDePontos) {
        <span class="titulo-serifa">Vai querer borda recheada?</span>
        <app-sim-nao class="resposta-borda" rotulo="Borda recheada" [resposta]="querBorda()" (respostaChange)="responderBorda($event === true)" />
        @if (querBorda()) {
          <app-lista-opcoes
            class="bordas"
            [compacta]="true"
            [opcoes]="bordas()"
            [selecionados]="bordaId() ? [bordaId()!] : []"
            (escolher)="bordaId.set($event)"
          />
        }
      }

      <app-campo-observacao [(valor)]="observacao" />

      @if (tamanhoDePontos) {
        <app-barra-acao [desabilitado]="saboresIds().length === 0 || !cabeNoSaldo()" (acionar)="adicionar()">
          <span class="acao-pontos">
            @if (saboresIds().length > 0 && !cabeNoSaldo()) {
              Pontos insuficientes
            } @else {
              Adicionar
            }
          </span>
        </app-barra-acao>
      } @else {
        <app-barra-adicionar
          [rotulo]="editando ? 'Salvar' : 'Adicionar'"
          [precoUnitario]="precoMontagem()"
          [maximo]="bordaDePontos ? 1 : infinito"
          [(quantidade)]="quantidade"
          (acionar)="adicionar()"
        />
      }
    </div>
  `,
  styles: `
    .acao-pontos {
      width: 100%;
      text-align: center;
    }
    .montador {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-top: 20px;
    }
    /* Lado a lado; numa tela muito estreita um fica embaixo do outro. */
    .tamanhos {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 10px;
      margin-bottom: 16px;
    }
    .titulo-tamanho {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 15px;
      font-weight: 600;
      color: #2c1d18;
    }
    /* Pizza cortada à esquerda, nome em cima e fatias embaixo; a bolinha à direita é a mesma da lista de sabores. */
    .tamanho {
      display: grid;
      grid-template-columns: auto 1fr auto;
      align-items: center;
      column-gap: 12px;
      row-gap: 1px;
      padding: 10px 14px 10px 10px;
      border: 1px solid #e5e5e5;
      border-radius: 10px;
      background: #fff;
      font: inherit;
      text-align: left;
      cursor: pointer;
      transition: background-color 0.18s ease, border-color 0.18s ease, scale 0.12s ease;
    }
    .tamanho:active {
      scale: 0.98;
    }
    .tamanho:hover:not(.ativo) {
      border-color: #d0d0d0;
    }
    .tamanho:focus-visible {
      outline: 2px solid var(--cor-marca, #5c1616);
      outline-offset: 2px;
    }
    .tamanho.ativo {
      border-color: var(--cor-marca, #5c1616);
      background: #faf3f3;
    }
    .nome-tamanho {
      grid-column: 2;
      font-family: var(--fonte-titulo, serif);
      font-size: 17px;
      font-weight: 600;
      line-height: 1.3;
      color: #2a2a2a;
    }
    .tamanho.ativo .nome-tamanho {
      color: var(--cor-marca, #5c1616);
    }
    .tamanho small {
      grid-column: 2;
      font-size: 12px;
      line-height: 1.3;
      color: #6b6b6b;
    }
    /* Título da seção na serifa da marca, igual ao da faixa dos sabores (estilo global do app do cliente). */
    .titulo-serifa {
      font-family: var(--fonte-titulo, serif);
      font-size: 20px;
      font-weight: 400;
      line-height: 1.25;
      color: #2a2a2a;
    }
    /* Pizza preenchida com os cortes em branco; a cor não muda com a seleção. */
    /* Pizza preenchida com os cortes em branco; a cor não muda com a seleção. */
    .fatias {
      grid-column: 1;
      grid-row: 1 / span 2;
      width: 30px;
      height: 30px;
      stroke-linecap: round;
    }
    .fatias circle {
      fill: #d4b2b2;
      stroke: none;
    }
    .fatias line {
      stroke: #fff;
      stroke-width: 1.4;
    }
    .marca-tamanho {
      grid-column: 3;
      grid-row: 1 / span 2;
    }
    @media (prefers-reduced-motion: reduce) {
      .tamanho {
        transition: none;
      }
    }
    .secao-escolha {
      scroll-margin-top: 60px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .depois-dos-sabores {
      scroll-margin-top: 70px;
    }
    .resposta-borda {
      margin-bottom: 12px;
    }
    .bordas {
      margin-bottom: 16px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MontarPizzaEntregaComponent {
  protected readonly servico = inject(EntregaService);
  private readonly router = inject(Router);
  private readonly snackbar = inject(SnackbarService);
  private readonly elemento: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly rota = inject(ActivatedRoute);

  private readonly tipo: TipoPizzaEntrega = this.rota.snapshot.paramMap.get('tipo') === 'doce' ? 'doce' : 'salgada';
  /** Troca por pontos (vem da aba Pontos): o tamanho já vem escolhido e só entram os sabores do cardápio de pontos. */
  protected readonly tamanhoDePontos = tamanhoDaQuery(this.rota.snapshot.queryParamMap.get('pontos'));
  protected readonly titulo = this.tamanhoDePontos
    ? this.tamanhoDePontos === 'GRANDE' ? 'Pizza Grande' : 'Pizza Média'
    : this.tipo === 'doce' ? 'Pizza Doce' : 'Pizza Salgada';
  protected readonly tamanhos: { valor: TamanhoEntrega; nome: string; fatias: number; cortes: { x: number; y: number }[] }[] = [
    { valor: 'MEDIA', nome: 'Média', fatias: 6, cortes: cortesDaPizza(6) },
    { valor: 'GRANDE', nome: 'Grande', fatias: 8, cortes: cortesDaPizza(8) },
  ];

  /** Começa sem nenhum marcado: o cliente precisa escolher antes dos sabores. */
  protected readonly tamanho = signal<TamanhoEntrega | null>(null);
  protected readonly saboresIds = signal<string[]>([]);
  protected readonly bordaId = signal<string | null>(null);
  protected readonly querBorda = signal<boolean | null>(true);
  protected readonly observacao = signal('');
  protected readonly buscaSabor = signal('');
  protected readonly quantidade = signal(1);
  private readonly depoisDosSabores = viewChild<ElementRef<HTMLElement>>('depoisDosSabores');

  protected readonly bordaResolvida = computed(
    () => this.servico.bordas().length === 0 || this.querBorda() === false || (this.querBorda() === true && this.bordaId() !== null),
  );

  protected readonly sabores = computed<OpcaoLista[]>(() => {
    const termo = semAcento(this.buscaSabor().trim());
    if (this.tamanhoDePontos) {
      return this.servico
        .linhas()
        .filter((linha) => linha.grupo === 'Pizza' && linha.tamanho === this.tamanhoDePontos && linha.pontos !== null)
        .filter((sabor) => !termo || semAcento(sabor.nome).includes(termo) || semAcento(sabor.descricao ?? '').includes(termo))
        .map((sabor) => ({ id: sabor.produtoId, nome: sabor.nome, descricao: sabor.descricao, pontos: sabor.pontos ?? 0, dinheiro: sabor.dinheiro ?? 0 }));
    }
    const tamanho = this.tamanho();
    return (tamanho ? this.servico.saboresDoTipo(this.tipo, tamanho) : this.saboresSemTamanho())
      .filter((sabor) => !termo || semAcento(sabor.nome).includes(termo) || semAcento(sabor.descricao ?? '').includes(termo))
      .map((sabor) => ({ id: sabor.produtoId, nome: sabor.nome, descricao: sabor.descricao, preco: tamanho ? sabor.preco : undefined }));
  });

  /** Antes de escolher o tamanho: todos os sabores, uma vez cada (e sem preço, que depende do tamanho). */
  private saboresSemTamanho(): LinhaCardapio[] {
    const medias = this.servico.saboresDoTipo(this.tipo, 'MEDIA');
    const nasMedias = new Set(medias.map((sabor) => sabor.produtoId));
    return [...medias, ...this.servico.saboresDoTipo(this.tipo, 'GRANDE').filter((sabor) => !nasMedias.has(sabor.produtoId))];
  }

  protected readonly bordas = computed<OpcaoLista[]>(() =>
    this.servico.bordas().map((borda) => ({ id: borda.id, nome: borda.nome, preco: borda.preco })),
  );

  protected readonly precoMontagem = computed(() => {
    const tamanho = this.tamanho();
    const borda = this.bordaDePontos ? null : this.bordaId();
    return tamanho && this.saboresIds().length ? this.servico.precoPizza(tamanho, this.saboresIds(), borda) : 0;
  });

  /** Pontos da pizza montada (o sabor mais caro); antes de escolher, o menor valor do tamanho. */
  protected readonly pontosMontagem = computed(() => {
    const tamanho = this.tamanho();
    if (tamanho && this.saboresIds().length > 0) {
      return this.servico.pontosDaPizza(tamanho, this.saboresIds()) ?? 0;
    }
    const valores = this.sabores().map((sabor) => sabor.pontos ?? 0);
    return valores.length ? Math.min(...valores) : 0;
  });
  protected readonly cabeNoSaldo = computed(() => this.pontosMontagem() <= this.servico.pontosRestantes());

  protected readonly editando = this.servico.pizzaPorId(this.rota.snapshot.queryParamMap.get('editar') ?? '') ?? null;
  /** Alterando pizza com borda trocada por pontos: a borda fica a mesma (sem preço) e a pizza vale uma unidade. */
  protected readonly bordaDePontos = !!this.editando?.bordaPorPontos;
  protected readonly infinito = Number.POSITIVE_INFINITY;

  constructor() {
    if (this.servico.linhas().length === 0) {
      this.servico.carregarCardapio();
    }
    if (this.tamanhoDePontos) {
      this.tamanho.set(this.tamanhoDePontos);
      this.servico.carregarPontos();
    }
    if (this.editando) {
      this.tamanho.set(this.editando.tamanho);
      this.saboresIds.set([...this.editando.saboresIds]);
      this.bordaId.set(this.editando.bordaId);
      this.querBorda.set(this.editando.bordaId !== null);
      this.observacao.set(this.editando.observacao ?? '');
      this.quantidade.set(this.editando.quantidade);
    }
  }

  protected escolherTamanho(tamanho: TamanhoEntrega): void {
    if (this.tamanho() !== tamanho) {
      this.tamanho.set(tamanho);
      this.saboresIds.set([]);
    }
  }

  protected responderBorda(quer: boolean): void {
    this.querBorda.set(quer);
    if (!quer) {
      this.bordaId.set(null);
    }
  }

  /** Avisa o que falta e leva até lá, que pode estar fora da tela. */
  private pedir(mensagem: string, seletor: string, bloco: ScrollLogicalPosition = 'center'): void {
    this.snackbar.mostrar(mensagem);
    this.elemento.nativeElement.querySelector(seletor)?.scrollIntoView({ behavior: 'smooth', block: bloco });
  }

  private pedirTamanho(): void {
    this.pedir('Escolha o tamanho para continuar', '.titulo-tamanho');
  }

  protected alternarSabor(produtoId: string): void {
    if (!this.tamanho()) {
      this.pedirTamanho();
      return;
    }
    const antes = this.saboresIds().length;
    this.saboresIds.update((ids) => {
      if (ids.includes(produtoId)) {
        return ids.filter((id) => id !== produtoId);
      }
      return ids.length >= 2 ? ids : [...ids, produtoId];
    });
    if (antes === 1 && this.saboresIds().length === 2) {
      setTimeout(() => this.depoisDosSabores()?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
    }
  }

  protected fechar(): void {
    this.router.navigateByUrl(
      this.editando ? ROTAS.entrega.finalizar : this.tamanhoDePontos ? ROTAS.entrega.pontos : ROTAS.entrega.inicio,
    );
  }

  protected adicionar(): void {
    const tamanho = this.tamanho();
    if (!tamanho) {
      this.pedirTamanho();
      return;
    }
    if (this.saboresIds().length === 0) {
      this.pedir('Escolha pelo menos 1 sabor', '.secao-escolha', 'start');
      return;
    }
    if (this.tamanhoDePontos) {
      if (this.servico.trocarPizzaPorPontos(this.saboresIds(), this.tamanhoDePontos, this.observacao().trim() || null)) {
        this.router.navigateByUrl(ROTAS.entrega.pontos);
      }
      return;
    }
    if (!this.bordaResolvida()) {
      this.pedir('Escolha o sabor da borda para continuar', '.bordas');
      return;
    }
    const montagem = {
      tamanho,
      saboresIds: this.saboresIds(),
      bordaId: this.bordaId(),
      observacao: this.observacao().trim() || null,
    };
    if (this.editando) {
      this.servico.atualizarPizza(this.editando.id, montagem);
      if (this.quantidade() !== this.editando.quantidade) {
        this.servico.alterarQuantidadePizza(this.editando.id, this.quantidade() - this.editando.quantidade);
      }
      this.router.navigateByUrl(ROTAS.entrega.finalizar);
      return;
    }
    this.servico.adicionarPizza(montagem, this.quantidade());
    this.router.navigateByUrl(ROTAS.entrega.inicio);
  }
}

function tamanhoDaQuery(valor: string | null): TamanhoEntrega | null {
  return valor === 'MEDIA' || valor === 'GRANDE' ? valor : null;
}

/** Pontas dos cortes da pizza desenhada (círculo de raio 10 no centro de 24×24). */
function cortesDaPizza(fatias: number): { x: number; y: number }[] {
  return Array.from({ length: fatias }, (_, indice) => {
    const angulo = (indice * 2 * Math.PI) / fatias - Math.PI / 2;
    return { x: 12 + 10 * Math.cos(angulo), y: 12 + 10 * Math.sin(angulo) };
  });
}
