import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ROTAS } from '../../core/config/caminhos';
import { BarraAcaoComponent } from '../../shared/barra-acao/barra-acao.component';
import { MoedaPipe } from '../../shared/moeda.pipe';
import { formatarPontos } from './dados';
import { EntregaService } from './entrega.service';

/** Barra "Ver sacola" no pé da tela, com a quantidade e o valor (ou os pontos, se só tem itens de pontos). */
@Component({
  selector: 'app-botao-sacola',
  imports: [BarraAcaoComponent, MoedaPipe],
  template: `
    <app-barra-acao [detalhe]="quantidade()" [valor]="soPontos() ? pontos() : (servico.subtotal() | moeda)" (acionar)="abrir()">
      Ver sacola
    </app-barra-acao>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BotaoSacolaComponent {
  protected readonly servico = inject(EntregaService);
  private readonly router = inject(Router);

  protected readonly soPontos = computed(() => this.servico.subtotal() === 0 && this.servico.pontosUsados() > 0);
  protected readonly pontos = computed(() => `${formatarPontos(this.servico.pontosUsados())} pts`);
  protected readonly quantidade = computed(() => {
    const total = this.servico.quantidadeTotal();
    return total === 1 ? '1 item' : `${total} itens`;
  });

  protected abrir(): void {
    this.router.navigateByUrl(ROTAS.entrega.finalizar);
  }
}
