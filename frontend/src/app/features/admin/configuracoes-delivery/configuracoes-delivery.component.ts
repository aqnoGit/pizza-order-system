import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CabecalhoPaginaComponent } from '../../../shared/admin-ui/cabecalho-pagina.component';
import { FotosDeliveryComponent } from '../fotos/fotos-delivery.component';
import { PromocoesComponent } from '../promocoes/promocoes.component';

/** Admin › Delivery › Configurações: imagens do app (carrossel e abertura) e promoções, numa tela só. */
@Component({
  selector: 'app-configuracoes-delivery',
  imports: [CabecalhoPaginaComponent, FotosDeliveryComponent, PromocoesComponent],
  template: `
    <app-cabecalho-pagina titulo="Configurações do delivery" />
    <app-promocoes [embutido]="true" />
    <app-fotos-delivery class="imagens" [embutido]="true" />
    <div class="espaco-final" aria-hidden="true"></div>
  `,
  styles: `
    :host { display: flex; flex-direction: column; flex: 1; min-height: 0; width: 100%; box-sizing: border-box; }
    .imagens { flex: 1 0 auto; }
    /* Margem no fim da página, como nas outras telas. */
    .espaco-final { flex: none; height: 32px; }
    @media (max-width: 767px) {
      .espaco-final { height: 24px; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfiguracoesDeliveryComponent {}
