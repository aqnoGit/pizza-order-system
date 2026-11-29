import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CabecalhoPaginaComponent } from '../../../shared/admin-ui/cabecalho-pagina.component';
import { KpiCardComponent } from '../../../shared/admin-ui/kpi-card.component';

/** Sem dados de pedidos no servidor ainda: os indicadores ficam vazios até a API de resumo existir. */
@Component({
  selector: 'app-visao-geral',
  imports: [CabecalhoPaginaComponent, KpiCardComponent],
  template: `
    <app-cabecalho-pagina rotulo="Painel" titulo="Visão geral" subtitulo="Resumo do dia" />

    <section class="grade">
      <app-kpi-card rotulo="Pedidos hoje" valor="—" icone="lucideClipboardList" />
      <app-kpi-card rotulo="Faturamento" valor="—" icone="lucideReceipt" />
      <app-kpi-card rotulo="Mesas ocupadas" valor="—" icone="lucideUsers" />
      <app-kpi-card rotulo="Tempo médio de preparo" valor="—" icone="lucideClock" />
    </section>

    <section class="grade-duas">
      <article class="card">
        <h2>Em andamento</h2>
        <p class="vazio">Nenhum pedido em andamento.</p>
      </article>
      <article class="card">
        <h2>Itens mais pedidos</h2>
        <p class="vazio">Sem dados ainda.</p>
      </article>
    </section>
  `,
  styleUrls: ['../shared/pagina-admin.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VisaoGeralComponent {}
