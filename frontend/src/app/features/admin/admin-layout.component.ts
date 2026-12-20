import { DadosPizzariaService } from '../../core/pizzaria/dados-pizzaria.service';
import { ROTAS } from '../../core/config/caminhos';
import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, HostListener } from '@angular/core';
import { inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideMenu,
  lucideBarChart3,
  lucideBookOpen,
  lucideBike,
  lucideClipboardList,
  lucideLogOut,
  lucideLayoutDashboard,
  lucideUsers,
  lucideSettings,
  lucideWallet,
} from '@ng-icons/lucide';
import { SnackbarComponent } from '../../shared/snackbar/snackbar.component';


interface ItemMenu {
  rota: string;
  rotulo: string;
  icone: string;
  subitens?: { rota: string; rotulo: string }[];
}

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgIcon, SnackbarComponent],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.scss',
  viewProviders: [
    provideIcons({
      lucideMenu,
      lucideBarChart3,
      lucideBookOpen,
      lucideBike,
      lucideClipboardList,
      lucideLogOut,
      lucideLayoutDashboard,
      lucideUsers,
      lucideSettings,
      lucideWallet,
    }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLayoutComponent {
  constructor() {
    // Nome e WhatsApp da pizzaria entram nas mensagens que a gestão manda aos clientes.
    inject(DadosPizzariaService).carregar();
    // No celular, as faixas de cima e de baixo (relógio e barra do navegador) usam o fundo da
    // página: deixa no vinho do topo. O conteúdo continua creme porque o layout tem fundo próprio.
    const documento = inject(DOCUMENT);
    const fundos = [documento.documentElement, documento.body];
    fundos.forEach((el) => (el.style.backgroundColor = '#5c1616'));
    inject(DestroyRef).onDestroy(() => fundos.forEach((el) => el.style.removeProperty('background-color')));
  }

  private readonly auth = inject(AuthService);

  protected readonly menuAberto = signal(false);
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((evento) => evento instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );
  /** A barra de cima fica vermelha na tela da cozinha. */
  protected readonly ehCozinha = computed(() => this.url().startsWith(ROTAS.admin + '/cozinha'));

  /** Telas do Delivery ocupam a largura toda. */
  protected readonly ehDelivery = computed(() => this.url().startsWith(ROTAS.admin + '/delivery'));

  /** Em tela cheia (API do navegador ou F11) a barra de cima da cozinha some para ganhar espaço. */
  protected readonly telaCheia = signal(false);

  @HostListener('window:resize')
  @HostListener('document:fullscreenchange')
  protected medirTelaCheia(): void {
    this.telaCheia.set(document.fullscreenElement !== null || window.outerHeight - window.innerHeight <= 10);
  }

  protected readonly itensMenu: ItemMenu[] = [
    {
      rota: 'caixa',
      rotulo: 'Caixa',
      icone: 'lucideWallet',
      subitens: [
        { rota: 'caixa', rotulo: 'Caixa da semana' },
        { rota: 'caixa/historico', rotulo: 'Histórico' },
      ],
    },
    { rota: 'cardapio', rotulo: 'Cardápio', icone: 'lucideBookOpen' },
    {
      rota: 'delivery',
      rotulo: 'Delivery',
      icone: 'lucideBike',
      subitens: [
        { rota: 'delivery', rotulo: 'Monitor' },
        { rota: 'delivery/configuracoes', rotulo: 'Configurações' },
      ],
    },
    { rota: 'pedidos', rotulo: 'Pedidos', icone: 'lucideClipboardList' },
    { rota: 'visao-geral', rotulo: 'Visão geral', icone: 'lucideLayoutDashboard' },
    { rota: 'configuracoes', rotulo: 'Configurações', icone: 'lucideSettings' },
  ];

  protected readonly perfis: ItemMenu[] = [
    { rota: ROTAS.admin + '/cozinha', rotulo: 'Cozinha', icone: 'lucideClipboardList' },
    { rota: ROTAS.admin + '/garcom', rotulo: 'Garçom', icone: 'lucideUsers' },
  ];

  /** Grupo do menu com as opções abertas (Caixa ou Delivery). */
  protected readonly grupoAberto = signal<string | null>(null);

  /** Abre ou fecha as opções de um grupo sem fechar o menu no celular. */
  protected alternarGrupo(evento: Event, rota: string): void {
    evento.stopPropagation();
    this.grupoAberto.update((aberto) => (aberto === rota ? null : rota));
  }

  protected alternarMenu(): void {
    this.menuAberto.update((aberto) => !aberto);
  }

  protected fecharMenu(): void {
    this.menuAberto.set(false);
  }

  protected sair(): void {
    this.auth.sair();
    void this.router.navigateByUrl(ROTAS.login);
  }
}
