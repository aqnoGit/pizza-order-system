import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ROTAS } from '../../core/config/caminhos';
import { BarraAdicionarComponent } from '../../shared/barra-acao/barra-adicionar.component';
import { CampoObservacaoComponent } from '../../shared/campo-observacao/campo-observacao.component';
import { FaixaEscolhaComponent } from '../../shared/escolha/faixa-escolha.component';
import { ListaOpcoesComponent, OpcaoLista } from '../../shared/escolha/lista-opcoes.component';
import { TituloPaginaComponent } from '../../shared/titulo-pagina/titulo-pagina.component';
import { semAcento } from '../../shared/util/texto';
import { TipoCalzoneEntrega } from './dados';
import { EntregaService } from './entrega.service';

@Component({
  selector: 'app-montar-calzone-entrega',
  imports: [BarraAdicionarComponent, CampoObservacaoComponent, FaixaEscolhaComponent, ListaOpcoesComponent, TituloPaginaComponent],
  template: `
    <app-titulo-pagina [comLinha]="true" [fixo]="true" [comFechar]="true" (fechar)="fechar()">{{ titulo }}</app-titulo-pagina>

    <div class="montador">
      <section class="secao-escolha">
        <app-faixa-escolha
          subtitulo="Escolha 1 opção"
          placeholderBusca="Buscar calzone pelo nome"
          [escolhidos]="produtoId() ? 1 : 0"
          [maximo]="1"
          [(busca)]="busca"
        />
        <app-lista-opcoes
          [opcoes]="calzones()"
          [selecionados]="produtoId() ? [produtoId()!] : []"
          textoVazio="Nenhum calzone encontrado."
          (escolher)="escolher($event)"
        />
      </section>

      <app-campo-observacao [(valor)]="observacao" />

      <app-barra-adicionar
        [rotulo]="editando ? 'Salvar' : 'Adicionar'"
        [precoUnitario]="precoSelecionado()"
        [desabilitado]="!produtoId()"
        [(quantidade)]="quantidade"
        (acionar)="adicionar()"
      />
    </div>
  `,
  styles: `
    .montador {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-top: 20px;
    }
    .secao-escolha {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MontarCalzoneEntregaComponent {
  protected readonly servico = inject(EntregaService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  private readonly tipo: TipoCalzoneEntrega = this.rota.snapshot.paramMap.get('tipo') === 'doce' ? 'doce' : 'salgado';
  protected readonly titulo = this.tipo === 'doce' ? 'Calzones Doces' : 'Calzones Salgados';

  protected readonly produtoId = signal<string | null>(null);
  protected readonly observacao = signal('');
  protected readonly busca = signal('');
  protected readonly quantidade = signal(1);

  protected readonly calzones = computed<OpcaoLista[]>(() => {
    const termo = semAcento(this.busca().trim());
    return this.servico
      .calzonesDoTipo(this.tipo)
      .filter((calzone) => !termo || semAcento(calzone.nome).includes(termo) || semAcento(calzone.descricao ?? '').includes(termo))
      .map((calzone) => ({ id: calzone.produtoId, nome: calzone.nome, descricao: calzone.descricao, preco: calzone.preco }));
  });

  protected readonly precoSelecionado = computed(() => {
    const id = this.produtoId();
    return this.servico.linhas().find((linha) => linha.grupo === 'Calzone' && linha.produtoId === id)?.preco ?? 0;
  });

  protected readonly editando = this.servico.calzonePorId(this.rota.snapshot.queryParamMap.get('editar') ?? '') ?? null;

  constructor() {
    if (this.servico.linhas().length === 0) {
      this.servico.carregarCardapio();
    }
    if (this.editando) {
      this.produtoId.set(this.editando.produtoId);
      this.observacao.set(this.editando.observacao ?? '');
      this.quantidade.set(this.editando.quantidade);
    }
  }

  protected escolher(id: string): void {
    this.produtoId.set(this.produtoId() === id ? null : id);
  }

  protected fechar(): void {
    this.router.navigateByUrl(this.editando ? ROTAS.entrega.finalizar : ROTAS.entrega.inicio);
  }

  protected adicionar(): void {
    const id = this.produtoId();
    if (!id) {
      return;
    }
    const observacao = this.observacao().trim() || null;
    if (this.editando) {
      this.servico.atualizarCalzone(this.editando.id, id, observacao, this.quantidade());
      this.router.navigateByUrl(ROTAS.entrega.finalizar);
      return;
    }
    this.servico.adicionarCalzone(id, observacao, this.quantidade());
    this.router.navigateByUrl(ROTAS.entrega.inicio);
  }
}
