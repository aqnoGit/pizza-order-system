import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { FuncionamentoService } from '../../core/funcionamento/funcionamento.service';
import { IconeWhatsappComponent } from '../../shared/icone-whatsapp/icone-whatsapp.component';
import { DadosPizzariaService } from '../../core/pizzaria/dados-pizzaria.service';

/** Informações da pizzaria: completas no Início; "soAjuda" deixa apenas o contato (pedido já encerrado). */
@Component({
  selector: 'app-rodape-entrega',
  imports: [IconeWhatsappComponent],
  template: `
    <footer class="rodape">
      @if (!soAjuda() && funcionamento.gruposDeHorario().length > 0) {
        <div class="bloco">
          <p>Horário de funcionamento:</p>
          @for (grupo of funcionamento.gruposDeHorario(); track grupo) {
            <p class="horario">{{ grupo }}</p>
          }
        </div>
      }
      @if (!soAjuda()) {
        <div class="bloco">
          <p>Onde estamos localizados:</p>
          <p class="endereco">{{ dadosPizzaria.dados().endereco }}</p>
        </div>
      }
      <div class="bloco">
        <p>Precisa de ajuda? Entre em contato:</p>
        <a class="whatsapp" [href]="'https://wa.me/' + dadosPizzaria.dados().whatsapp" target="_blank" rel="noopener" aria-label="Conversar no WhatsApp">
          <app-icone-whatsapp class="icone" />
          {{ dadosPizzaria.telefone() }}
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
      color: var(--cor-marca, #5c1616);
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
  protected readonly dadosPizzaria = inject(DadosPizzariaService);
  protected readonly funcionamento = inject(FuncionamentoService);
  readonly soAjuda = input(false);
}
