import { DadosPizzariaService } from '../../core/pizzaria/dados-pizzaria.service';
import { EntregaService } from './entrega.service';
import { VoltarEntregaService } from './voltar-entrega.service';
import { FuncionamentoService } from '../../core/funcionamento/funcionamento.service';
import { ROTAS } from '../../core/config/caminhos';
import { registrarTrocaDeTela } from '../../core/config/transicao-telas';
import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft } from '@ng-icons/lucide';
import { filter, map } from 'rxjs';
import { AbasComponent } from '../../shared/abas/abas.component';
import { ABAS_ENTREGA, ICONES_ABAS_ENTREGA } from './abas-entrega';
import { RodapeEntregaComponent } from './rodape-entrega.component';
import { ToastEntregaComponent } from './toast-entrega.component';
import { AberturaEntregaComponent } from './abertura-entrega.component';
import { FotosVitrineService } from '../../core/vitrine/fotos-vitrine.service';

@Component({
  selector: 'app-entrega-layout',
  imports: [AbasComponent, AberturaEntregaComponent, NgIcon, RodapeEntregaComponent, RouterOutlet, ToastEntregaComponent],
  viewProviders: [provideIcons({ lucideChevronLeft, ...ICONES_ABAS_ENTREGA })],
  host: { class: 'tema-pizzaria', '[class.com-abas]': 'mostrarAbas()' },
  template: `
    <app-abertura-entrega />
    <app-toast-entrega />
    <header class="cabecalho">
      @if (destinoVoltar(); as destino) {
        <button type="button" class="botao-topo voltar" aria-label="Voltar" (click)="voltar(destino)">
          <ng-icon name="lucideChevronLeft" />
        </button>
      }
      <img src="logo-pede-pizza.png" alt="Pede Pizza" class="logo" />
    </header>

    <main class="conteudo">
      <router-outlet />
      @if (!naInicial()) {
        <app-rodape-entrega />
      }
    </main>
    @if (mostrarAbas()) {
      <app-abas class="abas" [abas]="abas()" [caminho]="caminho()" />
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: 100vh;
      height: 100dvh;
      background: #fff;
      color: #2a2a2a;
    }
    :host.com-abas {
      --altura-abas: calc(63px + max(20px, env(safe-area-inset-bottom)));
      /* Com o menu embaixo, é ele quem respeita a borda do celular, não a barra de ação. */
      --folga-barra: 0px;
    }
    .abas {
      flex: none;
      height: var(--altura-abas);
    }
    .cabecalho {
      flex-shrink: 0;
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      background: var(--cor-marca, #5c1616);
    }
    .logo {
      grid-column: 2;
      height: 44px;
      filter: brightness(0) invert(1);
    }
    .logo {
      grid-row: 1;
    }
    .voltar {
      grid-column: 1;
      grid-row: 1;
      justify-self: start;
    }
    .botao-topo {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      border: none;
      background: transparent;
      color: #fff;
      font-size: 26px;
      cursor: pointer;
    }
    /* Espaço no fim da rolagem para nada ficar atrás da barra fixa. No Safari o padding de baixo de uma
       área de rolagem em coluna flex é ignorado, por isso é um bloco vazio. */
    .conteudo::after {
      content: '';
      flex: none;
      height: calc(88px + var(--folga-barra, max(20px, env(safe-area-inset-bottom))));
    }
    .conteudo > app-rodape-entrega {
      margin-top: auto;
    }
    .conteudo:not(:has(app-barra-acao))::after {
      height: 12px;
    }
    .conteudo:has(app-cardapio-entrega)::after {
      display: none;
    }
    .conteudo:has(app-cardapio-entrega) {
      padding-bottom: 0;
    }
    .conteudo {
      box-sizing: border-box;
      width: 100%;
      max-width: 560px;
      margin: 0 auto;
      flex: 1;
      min-height: 0;
      overflow-x: hidden;
      overflow-y: auto;
      overscroll-behavior: none;
      padding: 16px 16px 0;
      display: flex;
      flex-direction: column;
    }
    /* Resposta ao toque em todos os botões do delivery. */
    :host ::ng-deep button {
      transition: scale 0.15s ease;
    }
    :host ::ng-deep button:active:not(:disabled) {
      scale: 0.97;
    }
    @media (prefers-reduced-motion: reduce) {
      :host ::ng-deep button {
        transition: none;
      }
    }
    /* No iPhone, campo com letra menor que 16px faz o Safari dar zoom ao digitar. */
    :host ::ng-deep input,
    :host ::ng-deep textarea,
    :host ::ng-deep select {
      font-size: 16px !important;
    }
    :host ::ng-deep app-cardapio-entrega {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntregaLayoutComponent {
  private readonly router = inject(Router);
  private readonly entrega = inject(EntregaService);
  private readonly voltarDaTela = inject(VoltarEntregaService);
  /** A aba Promoções só aparece quando há alguma promoção ativa; Pontos, só para quem fez login. */
  protected readonly abas = computed(() =>
    ABAS_ENTREGA.filter(
      (aba) =>
        (aba.rota !== ROTAS.entrega.promocoes || this.entrega.promocoes().length > 0) &&
        (aba.rota !== ROTAS.entrega.pontos || this.entrega.cliente() !== null),
    ),
  );

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe(() => registrarTrocaDeTela());
    // A área da barra de status do celular usa o fundo da página (no iPhone, o do body); no delivery
    // ela fica no vermelho do header. O conteúdo continua branco porque o layout tem fundo próprio.
    const documento = inject(DOCUMENT);
    const fundos = [documento.documentElement, documento.body];
    fundos.forEach((el) => (el.style.backgroundColor = '#5c1616'));
    inject(DestroyRef).onDestroy(() => fundos.forEach((el) => el.style.removeProperty('background-color')));
    inject(FotosVitrineService).carregar();
    inject(EntregaService).carregarPromocoes();
    // Aberto/fechado: confere ao abrir e a cada minuto, para o aviso aparecer sem recarregar.
    const funcionamento = inject(FuncionamentoService);
    funcionamento.carregar();
    inject(DadosPizzariaService).carregar();
    const relogio = setInterval(() => {
      funcionamento.carregar();
      this.entrega.carregarPromocoes(true);
    }, 60_000);
    // Ao voltar para o app (trocou de aba ou desbloqueou o celular), confere na hora.
    const aoVoltar = () => {
      if (documento.visibilityState === 'visible') {
        funcionamento.carregar();
        this.entrega.carregarPromocoes(true);
      }
    };
    documento.addEventListener('visibilitychange', aoVoltar);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(relogio);
      documento.removeEventListener('visibilitychange', aoVoltar);
    });
  }

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd),
      map((evento) => evento.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly caminho = computed(() => this.url().split('?')[0]);
  protected readonly naInicial = computed(() => [ROTAS.entrega.inicio, ''].includes(this.caminho()));
  /** Durante o pedido (montagem e sacola) o menu sai, e fica só a barra de ação. */
  protected readonly mostrarAbas = computed(() => !/^\/(pizza|calzone|finalizar)(\/|$)/.test(this.caminho()));

  protected readonly destinoVoltar = computed(() => {
    const caminho = this.caminho();
    if ([ROTAS.entrega.inicio, '', ROTAS.entrega.promocoes, ROTAS.entrega.pedidos].includes(caminho)) {
      return null;
    }
    if (/^\/(pizza|calzone)\//.test(caminho)) {
      return null;
    }
    if (caminho.startsWith(ROTAS.entrega.pedido(''))) {
      return ROTAS.entrega.pedidos;
    }
    return ROTAS.entrega.inicio;
  });

  protected voltar(destino: string): void {
    const acao = this.voltarDaTela.acao();
    if (acao) {
      acao();
    } else {
      this.router.navigateByUrl(destino);
    }
  }
}
