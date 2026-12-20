import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { SnackbarService } from '../../shared/snackbar/snackbar.service';
import { FuncionamentoService } from '../../core/funcionamento/funcionamento.service';
import { TemposDelivery } from '../entrega/dados';
import { CampoTempoComponent } from './campo-tempo.component';
import { ToggleComponent } from '../../shared/admin-ui/toggle.component';
import { EntregasService } from './entregas.service';

@Component({
  selector: 'app-tempos-delivery',
  imports: [CampoTempoComponent, ToggleComponent],
  template: `
    <!-- Pizzaria aberta/fechada para pedidos do delivery (o caixa é outra coisa). -->
    @if (funcionamento.aberta() !== null) {
      <span class="loja">
        <span class="capsula-loja">
        <app-toggle
          class="chave-loja"
          [ligado]="!!funcionamento.aberta()"
          [comRotulo]="false"
          (alterado)="alternarLoja()"
        />
        <!-- As duas palavras ocupam o mesmo lugar: a cápsula não muda de tamanho ao trocar. -->
        <span class="estado" [class.fechada]="!funcionamento.aberta()" (click)="alternarLoja()">
          <span [class.oculto]="!funcionamento.aberta()">Pizzaria aberta</span>
          <span [class.oculto]="!!funcionamento.aberta()" [attr.aria-hidden]="!!funcionamento.aberta()">Pizzaria fechada</span>
        </span>
        </span>
      </span>
    }
    @if (tempos(); as atuais) {
      <app-campo-tempo rotulo="Entrega" icone="lucideBike" [minutos]="atuais.entregaMin" (alterado)="salvar({ entregaMin: $event })" />
      <app-campo-tempo rotulo="Retirada" icone="lucideStore" [minutos]="atuais.retiradaMin" (alterado)="salvar({ retiradaMin: $event })" />
    }
  `,
  styles: `
    /* Sem caixa em volta: os dois tempos soltos, separados por um traço vertical sutil. */
    :host {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 16px;
    }
    :host:empty {
      display: none;
    }
    .loja { display: inline-flex; align-items: center; gap: 8px; }
    /* Chave pequena, igual à do cardápio da gestão. */
    .chave-loja { --toggle-largura: 40px; --toggle-altura: 22px; }
    /* Mesma cápsula do − número + do tempo médio. */
    .capsula-loja {
      display: inline-flex; align-items: center; gap: 8px; box-sizing: border-box; height: 32px; padding: 0 12px 0 5px;
      border: 1px solid #e5ddd3; border-radius: 999px; background: #fff;
    }
    .estado { display: inline-grid; font-size: 14px; font-weight: 600; color: #2f5d39; cursor: pointer; user-select: none; }
    .estado > span { grid-area: 1 / 1; }
    .estado .oculto { visibility: hidden; }
    .estado.fechada { color: #8c1d18; }
    .loja + app-campo-tempo,
    app-campo-tempo + app-campo-tempo {
      padding-left: 16px;
      border-left: 1px solid #e5ddd3;
    }
    @media (max-width: 767px) {
      .loja + app-campo-tempo,
      app-campo-tempo + app-campo-tempo {
        padding-left: 0;
        border-left: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemposDeliveryComponent {
  private readonly servico = inject(EntregasService);
  private readonly snackbar = inject(SnackbarService);
  protected readonly funcionamento = inject(FuncionamentoService);
  protected readonly alterandoLoja = signal(false);
  private readonly recurso = rxResource({ stream: () => this.servico.buscarTempos() });
  /** Valor exibido; o salvar troca na hora e volta ao anterior se der erro. */
  protected readonly tempos = this.recurso.value;

  constructor() {
    this.funcionamento.carregar();
    effect(() => {
      if (this.recurso.error()) {
        this.snackbar.mostrar('Não foi possível carregar o tempo médio.');
      }
    });
  }

  protected alternarLoja(): void {
    if (this.alterandoLoja()) {
      return;
    }
    const abrir = !this.funcionamento.aberta();
    this.alterandoLoja.set(true);
    this.funcionamento.alterar(abrir).subscribe({
      next: () => {
        this.alterandoLoja.set(false);
        this.snackbar.mostrar(abrir ? 'Pizzaria aberta: o delivery voltou a aceitar pedidos.' : 'Pizzaria fechada: o delivery parou de aceitar pedidos.');
      },
      error: () => {
        this.alterandoLoja.set(false);
        this.snackbar.mostrar('Não foi possível abrir/fechar a pizzaria. Tente de novo.');
      },
    });
  }

  protected salvar(mudanca: Partial<TemposDelivery>): void {
    const anteriores = this.tempos();
    if (!anteriores) {
      return;
    }
    const novos = { ...anteriores, ...mudanca };
    this.tempos.set(novos);
    this.servico.salvarTempos(novos).subscribe({
      next: () => this.snackbar.mostrar('Tempo médio atualizado.'),
      error: () => {
        this.tempos.set(anteriores);
        this.snackbar.mostrar('Não foi possível salvar o tempo médio. Tente de novo.');
      },
    });
  }
}
