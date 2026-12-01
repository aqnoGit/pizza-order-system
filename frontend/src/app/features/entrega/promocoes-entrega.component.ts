import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TituloPaginaComponent } from '../../shared/titulo-pagina/titulo-pagina.component';

@Component({
  imports: [TituloPaginaComponent],
  selector: 'app-promocoes-entrega',
  template: `
    <app-titulo-pagina>Promoções</app-titulo-pagina>
    <p class="aviso">Nenhuma promoção no momento.</p>
  `,
  styles: `
    .aviso {
      color: #6b6b6b;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PromocoesEntregaComponent {}
