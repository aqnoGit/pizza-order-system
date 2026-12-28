import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { ContadorQuantidadeComponent } from '../contador-quantidade/contador-quantidade.component';
import { MoedaPipe } from '../moeda.pipe';
import { BarraAcaoComponent } from './barra-acao.component';

@Component({
  selector: 'app-barra-adicionar',
  imports: [BarraAcaoComponent, ContadorQuantidadeComponent, MoedaPipe],
  template: `
    <app-barra-acao [desabilitado]="desabilitado()" (acionar)="acionar.emit()">
      <app-contador-quantidade antesDoBotao [maximo]="maximo()" [(quantidade)]="quantidade" />
      <span class="acao">
        <span>{{ rotulo() }}</span>
        <span>{{ precoUnitario() * quantidade() | moeda }}</span>
      </span>
    </app-barra-acao>
  `,
  styles: `
    .acao {
      display: flex;
      justify-content: space-between;
      align-items: center;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarraAdicionarComponent {
  readonly rotulo = input('Adicionar');
  readonly precoUnitario = input(0);
  readonly desabilitado = input(false);
  readonly maximo = input(Number.POSITIVE_INFINITY);
  readonly quantidade = model(1);
  readonly acionar = output<void>();
}
