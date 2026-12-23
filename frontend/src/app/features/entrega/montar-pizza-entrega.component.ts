import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ROTAS } from '../../core/config/caminhos';
import { BarraAcaoComponent } from '../../shared/barra-acao/barra-acao.component';
import { BarraAdicionarComponent } from '../../shared/barra-acao/barra-adicionar.component';
import { CampoObservacaoComponent } from '../../shared/campo-observacao/campo-observacao.component';
import { DiscoFatiasComponent } from '../../shared/disco-fatias/disco-fatias.component';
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
    CampoObservacaoComponent,
    DiscoFatiasComponent,
    FaixaEscolhaComponent,
    ListaOpcoesComponent,
    SimNaoComponent,
    TituloPaginaComponent,
  ],
  template: `
    <app-titulo-pagina [comLinha]="true" [fixo]="true" [comFechar]="true" (fechar)="fechar()">{{ titulo }}</app-titulo-pagina>

    <div class="montador">
      @if (!tamanhoDePontos) {
      <span class="titulo-tamanho">Escolha o tamanho <small>Obrigatório</small></span>
      <div class="tamanhos" role="radiogroup" aria-label="Tamanho da pizza" aria-required="true">
        @for (opcao of tamanhos; track opcao.valor) {
          @let ativo = tamanho() === opcao.valor;
          <button type="button" role="radio" class="tamanho" [class.ativo]="ativo" [attr.aria-checked]="ativo" (click)="escolherTamanho(opcao.valor)">
            <span class="disco">
              <app-disco-fatias [fatias]="opcao.fatias" [tamanho]="opcao.disco" />
            </span>
            <span class="nome-tamanho">{{ opcao.nome }}</span>
            <small>{{ opcao.fatias }} fatias</small>
          </button>
        }
      </div>
      }

      <section class="secao-escolha">
        <app-faixa-escolha
          titulo="Escolha até 2 sabores"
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
      @if (servico.bordas().length > 0 && !tamanhoDePontos) {
        <span class="rotulo-campo">Vai querer borda recheada?</span>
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
    .rotulo-campo {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #6b6b6b;
    }
    .tamanhos {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 16px;
    }
    .titulo-tamanho {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 14px;
      font-weight: 600;
      color: #2c1d18;
    }
    .titulo-tamanho small {
      padding: 4px 8px;
      border-radius: 6px;
      background: #6b6b6b;
      font-size: 11px;
      font-weight: 700;
      color: #fff;
    }
    /* Os dois cards têm a mesma estrutura; só a borda e o fundo mudam no ativo. */
    .tamanho {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      padding: 14px 8px 12px;
      border: 1px solid #e5ddd3;
      border-radius: 14px;
      background: #fff;
      font: inherit;
      color: #b9b2a8;
      cursor: pointer;
      transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, scale 0.15s ease;
    }
    .tamanho.ativo {
      /* 1.5px sem mexer no tamanho do card: 1px de borda + 0.5px de sombra interna. */
      border-color: var(--cor-marca, #5c1616);
      box-shadow: inset 0 0 0 0.5px var(--cor-marca, #5c1616);
      background: #faf4f2;
      color: var(--cor-marca, #5c1616);
    }
    /* Altura fixa: o disco da Média (menor) fica alinhado pela base com o da Grande. */
    .disco {
      display: flex;
      align-items: flex-end;
      justify-content: center;
      height: 54px;
      margin-bottom: 8px;
    }
    .nome-tamanho {
      font-size: 16px;
      font-weight: 600;
      color: #6b6b6b;
    }
    .tamanho.ativo .nome-tamanho {
      color: #2a2a2a;
    }
    .tamanho small {
      font-size: 12px;
      color: #8a8a8a;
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
  protected readonly tamanhos: { valor: TamanhoEntrega; nome: string; fatias: number; disco: number }[] = [
    { valor: 'MEDIA', nome: 'Média', fatias: 6, disco: 44 },
    { valor: 'GRANDE', nome: 'Grande', fatias: 8, disco: 54 },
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
    return tamanho && this.saboresIds().length ? this.servico.precoPizza(tamanho, this.saboresIds(), this.bordaId()) : 0;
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
