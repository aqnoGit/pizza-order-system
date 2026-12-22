import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideShoppingBag } from '@ng-icons/lucide';
import { ROTAS } from '../../core/config/caminhos';
import { BarraAcaoComponent } from '../../shared/barra-acao/barra-acao.component';
import { MoedaPipe } from '../../shared/moeda.pipe';
import { formatarPontos } from './dados';
import { EntregaService } from './entrega.service';

/** Barra "Ver sacola" no pé da tela, com a quantidade e o valor (ou os pontos, se só tem itens de pontos). */
@Component({
  selector: 'app-botao-sacola',
  imports: [BarraAcaoComponent, NgIcon, MoedaPipe],
  viewProviders: [provideIcons({ lucideShoppingBag })],
  template: `
    <app-barra-acao rotulo="Ver sacola" (acionar)="abrir()">
      <span class="sacola">
        <span class="sacola-icone">
          <ng-icon name="lucideShoppingBag" />
          <span class="sacola-quantidade">{{ servico.quantidadeTotal() }}</span>
        </span>
        <span class="sacola-texto">Ver sacola</span>
        <span class="sacola-valor">
          @if (soPontos()) {
            {{ pontos() }} pts
          } @else {
            {{ servico.subtotal() | moeda }}
          }
        </span>
      </span>
    </app-barra-acao>
  `,
  styles: `
    .sacola {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      width: 100%;
    }
    .sacola-icone {
      position: relative;
      justify-self: start;
      display: inline-flex;
      font-size: 26px;
    }
    .sacola-icone ng-icon {
      font-size: 26px;
    }
    .sacola-quantidade {
      position: absolute;
      right: -8px;
      bottom: -6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 18px;
      height: 18px;
      padding: 0 4px;
      box-sizing: border-box;
      border-radius: 9px;
      background: #fff;
      color: var(--cor-marca, #5c1616);
      font-size: 11px;
      font-weight: 700;
    }
    .sacola-texto {
      font-size: 17px;
      font-weight: 700;
    }
    .sacola-valor {
      justify-self: end;
      font-size: 16px;
      font-weight: 500;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BotaoSacolaComponent {
  protected readonly servico = inject(EntregaService);
  private readonly router = inject(Router);

  protected readonly soPontos = computed(() => this.servico.subtotal() === 0 && this.servico.pontosUsados() > 0);
  protected readonly pontos = computed(() => formatarPontos(this.servico.pontosUsados()));

  protected abrir(): void {
    this.router.navigateByUrl(ROTAS.entrega.finalizar);
  }
}
