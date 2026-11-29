import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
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
  lucideClipboardList,
  lucideLayoutDashboard,
  lucideUsers,
  lucideWallet,
} from '@ng-icons/lucide';
import { TopoAdminComponent } from '../../shared/admin-ui/topo-admin.component';
import { SnackbarComponent } from '../../shared/snackbar/snackbar.component';

interface ItemMenu {
  rota: string;
  rotulo: string;
  icone: string;
  subitens?: { rota: string; rotulo: string }[];
}

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgIcon, TopoAdminComponent, SnackbarComponent],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.scss',
  viewProviders: [
    provideIcons({
      lucideMenu,
      lucideBarChart3,
      lucideBookOpen,
      lucideClipboardList,
      lucideLayoutDashboard,
      lucideUsers,
      lucideWallet,
    }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLayoutComponent {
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
  protected readonly ehCozinha = computed(() => this.url().startsWith('/admin/cozinha'));

  protected readonly itensMenu: ItemMenu[] = [
    { rota: 'visao-geral', rotulo: 'Visão geral', icone: 'lucideLayoutDashboard' },
    {
      rota: 'caixa',
      rotulo: 'Caixa',
      icone: 'lucideWallet',
      subitens: [
        { rota: 'caixa', rotulo: 'Caixa do dia' },
        { rota: 'caixa/historico', rotulo: 'Histórico' },
      ],
    },
    { rota: 'pedidos', rotulo: 'Pedidos', icone: 'lucideClipboardList' },
    { rota: 'cardapio', rotulo: 'Cardápio', icone: 'lucideBookOpen' },
    { rota: 'equipe', rotulo: 'Equipe', icone: 'lucideUsers' },
    { rota: 'relatorios', rotulo: 'Relatórios', icone: 'lucideBarChart3' },
  ];

  protected readonly perfis: ItemMenu[] = [
    { rota: '/admin/garcom', rotulo: 'Garçom', icone: 'lucideUsers' },
    { rota: '/admin/cozinha', rotulo: 'Cozinha', icone: 'lucideClipboardList' },
  ];

  protected readonly caixaAberto = signal(false);

  /** Abre ou fecha as opções de Caixa sem fechar o menu no celular. */
  protected alternarCaixa(evento: Event): void {
    evento.stopPropagation();
    this.caixaAberto.update((aberto) => !aberto);
  }

  protected alternarMenu(): void {
    this.menuAberto.update((aberto) => !aberto);
  }

  protected fecharMenu(): void {
    this.menuAberto.set(false);
  }

  protected sair(): void {
    this.auth.sair();
    void this.router.navigateByUrl('/login');
  }
}
