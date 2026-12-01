import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IconeWhatsappComponent } from '../../shared/icone-whatsapp/icone-whatsapp.component';
import { PIZZARIA } from '../../core/config/pizzaria';
import { formatarTelefone } from '../../shared/util/texto';

@Component({
  selector: 'app-rodape-entrega',
  imports: [IconeWhatsappComponent],
  template: `
    <footer class="rodape">
      <div class="bloco">
        <p>Onde estamos localizados:</p>
        <p class="endereco">{{ pizzaria.endereco }}</p>
      </div>
      <div class="bloco">
        <p>Precisa de ajuda? Entre em contato:</p>
        <a class="whatsapp" [href]="'https://wa.me/' + pizzaria.whatsapp" target="_blank" rel="noopener" aria-label="Conversar no WhatsApp">
          <app-icone-whatsapp class="icone" />
          {{ telefone }}
        </a>
      </div>
    </footer>
  `,
  styles: `
    .rodape {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
      margin-top: 16px;
      padding: 24px 0 8px;
      border-top: 1px solid #ece6da;
      text-align: left;
      font-size: min(13px, calc((100vw - 32px) / 31));
      color: #8a8a8a;
    }
    p {
      margin: 0;
    }
    .bloco {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      max-width: 100%;
    }
    .endereco {
      max-width: 100%;
      white-space: nowrap;
    }
    .whatsapp {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      color: var(--cor-marca, #a13337);
      text-decoration: none;
      white-space: nowrap;
    }
    .icone {
      font-size: 1.2em;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RodapeEntregaComponent {
  protected readonly pizzaria = PIZZARIA;
  protected readonly telefone = formatarTelefone(PIZZARIA.whatsapp.replace(/^55/, ''));
}
