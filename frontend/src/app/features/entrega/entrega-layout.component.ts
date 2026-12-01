import { ROTAS } from '../../core/config/caminhos';
import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideLogIn, lucideLogOut, lucideMenu, lucideReceipt } from '@ng-icons/lucide';
import { filter, map } from 'rxjs';
import { EntregaService } from './entrega.service';

@Component({
  selector: 'app-entrega-layout',
  imports: [NgIcon, RouterOutlet],
  viewProviders: [provideIcons({ lucideChevronLeft, lucideLogIn, lucideLogOut, lucideMenu, lucideReceipt })],
  template: `
    <header class="cabecalho">
      @if (destinoVoltar(); as destino) {
        <button type="button" class="botao-topo voltar" aria-label="Voltar" (click)="ir(destino)">
          <ng-icon name="lucideChevronLeft" />
        </button>
      }
      <img src="logo-pede-pizza.png" alt="Pede Pizza" class="logo" />
      <button type="button" class="botao-topo hamburguer" aria-label="Abrir menu" (click)="menuAberto.set(!menuAberto())">
        <ng-icon name="lucideMenu" />
      </button>
    </header>

    @if (menuAberto()) {
      <div class="fundo-menu" (click)="menuAberto.set(false)"></div>
    }
    <aside class="menu" [class.aberto]="menuAberto()">
      @if (servico.cliente(); as cliente) {
        <div class="usuario">
          <span class="usuario-inicial">{{ iniciais(cliente.nome) }}</span>
          <strong>{{ cliente.nome }}</strong>
        </div>
      }
      <nav class="opcoes">
        <button type="button" class="item" (click)="ir(ROTAS.entrega.pedidos)">
          <ng-icon name="lucideReceipt" />
          <span>Meus pedidos</span>
        </button>
        @if (servico.cliente()) {
          <button type="button" class="item" (click)="sair()">
            <ng-icon name="lucideLogOut" />
            <span>Sair</span>
          </button>
        } @else {
          <button type="button" class="item" (click)="ir(ROTAS.entrega.entrar + '?retorno=' + ROTAS.entrega.inicio)">
            <ng-icon name="lucideLogIn" />
            <span>Entrar</span>
          </button>
        }
      </nav>
    </aside>
    <main class="conteudo">
      <router-outlet />
    </main>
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
    .cabecalho {
      flex-shrink: 0;
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      background: var(--cor-marca, #a13337);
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
    .hamburguer {
      grid-column: 3;
      grid-row: 1;
      justify-self: end;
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
    .menu {
      display: flex;
      flex-direction: column;
      gap: 12px;
      position: fixed;
      top: 0;
      bottom: 0;
      right: 0;
      z-index: 30;
      width: 240px;
      max-width: 85vw;
      padding: 24px 16px;
      box-sizing: border-box;
      background: var(--cor-marca, #a13337);
      transform: translateX(100%);
      transition: transform 0.25s ease;
    }
    .menu.aberto {
      transform: none;
    }
    .fundo-menu {
      position: fixed;
      inset: 0;
      z-index: 25;
      background: rgba(0, 0, 0, 0.4);
    }
    .usuario {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-top: 32px;
      padding: 12px;
      color: #fff;
      font-size: 15px;
    }
    .usuario-inicial {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.2);
      font-size: 12px;
    }
    .opcoes {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-top: auto;
    }
    .item {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 14px 16px;
      border: none;
      border-radius: 10px;
      background: transparent;
      color: #fff;
      font: inherit;
      font-size: 18px;
      text-align: left;
      cursor: pointer;
    }
    .item ng-icon {
      font-size: 22px;
    }
    .item:hover {
      background: rgba(255, 255, 255, 0.15);
    }
    /* Espaço no fim da rolagem para nada ficar atrás da barra fixa. No Safari o padding de baixo de uma
       área de rolagem em coluna flex é ignorado, por isso é um bloco vazio. */
    .conteudo::after {
      content: '';
      flex: none;
      height: 150px;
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
      overflow-y: auto;
      padding: 16px 16px 0;
      display: flex;
      flex-direction: column;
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
  protected readonly servico = inject(EntregaService);
  private readonly router = inject(Router);

  protected readonly menuAberto = signal(false);

  constructor() {
    // A área da barra de status do celular usa o fundo da página; no delivery ela fica no vermelho do header.
    const raiz = inject(DOCUMENT).documentElement;
    raiz.style.backgroundColor = 'var(--cor-marca, #a13337)';
    inject(DestroyRef).onDestroy(() => raiz.style.removeProperty('background-color'));
  }
  protected readonly ROTAS = ROTAS;

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd),
      map((evento) => evento.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly destinoVoltar = computed(() => {
    const [caminho, busca = ''] = this.url().split('?');
    if (caminho === ROTAS.entrega.inicio || caminho === '/entrega/') {
      return null;
    }
    if (/^\/entrega\/(pizza|calzone)\//.test(caminho)) {
      return new URLSearchParams(busca).has('editar') ? ROTAS.entrega.finalizar : ROTAS.entrega.inicio;
    }
    if (caminho.startsWith(ROTAS.entrega.pedido(''))) {
      return ROTAS.entrega.pedidos;
    }
    return ROTAS.entrega.inicio;
  });

  protected iniciais(nome: string): string {
    return nome
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((parte) => parte.charAt(0).toUpperCase())
      .join('');
  }

  protected ir(url: string): void {
    this.menuAberto.set(false);
    this.router.navigateByUrl(url);
  }

  protected sair(): void {
    this.menuAberto.set(false);
    this.servico.sair();
    this.router.navigateByUrl(ROTAS.entrega.inicio);
  }
}
