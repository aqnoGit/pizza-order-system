import { ROTAS } from '../../core/config/caminhos';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MoedaPipe } from '../../shared/moeda.pipe';
import { TipoCalzoneEntrega } from './dados';
import { EntregaService } from './entrega.service';

@Component({
  selector: 'app-montar-calzone-entrega',
  imports: [MoedaPipe],
  template: `
    <h1 class="titulo">{{ titulo() }}</h1>

    <span class="rotulo-campo">Escolha o calzone</span>
    <ul class="sabores">
      @for (calzone of calzonesFiltrados(); track calzone.produtoId) {
        <li>
          <button type="button" class="sabor" [class.ativo]="produtoId() === calzone.produtoId" (click)="escolher(calzone.produtoId)">
            <span class="sabor-nome">{{ calzone.nome }}</span>
            @if (calzone.descricao) {
              <span class="sabor-descricao">{{ calzone.descricao }}</span>
            }
            <span class="sabor-preco">{{ calzone.preco | moeda }}</span>
          </button>
        </li>
      } @empty {
        <li class="aviso">Nenhum calzone encontrado.</li>
      }
    </ul>

    <span class="rotulo-campo">Observação</span>
    <input
      type="text"
      class="busca-sabor"
      placeholder="Ex.: sem cebola"
      [value]="observacao()"
      (input)="observacao.set(valor($event))"
    />

    <button type="button" class="botao-contorno" [disabled]="!produtoId()" (click)="adicionar()">
      {{ editando ? 'Salvar' : 'Adicionar' }} ({{ precoSelecionado() | moeda }})
    </button>
  `,
  styles: `
    .voltar {
      display: inline-block;
      margin-bottom: 8px;
      padding: 8px 14px;
      border-radius: 10px;
      background: #fff;
      font-size: 14px;
      color: var(--cor-marca, #a13337);
      text-decoration: none;
    }
    .titulo {
      margin: 0 0 12px;
      font-family: var(--fonte-titulo, serif);
      font-size: 26px;
      font-weight: 400;
    }
    .rotulo-campo {
      display: block;
      margin: 12px 0 8px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #6b6b6b;
    }
    .busca-sabor {
      width: 100%;
      height: 44px;
      box-sizing: border-box;
      padding: 0 12px;
      border: 1px solid #d9d0c2;
      border-radius: 10px;
      background: #fff;
      font: inherit;
      font-size: 15px;
    }
    .busca-sabor:focus {
      outline: none;
      border-color: var(--cor-marca, #a13337);
    }
    .sabores {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin: 0 0 8px;
      padding: 0;
      list-style: none;
      max-height: 240px;
      overflow-y: auto;
    }
    .sabor {
      display: grid;
      grid-template-columns: 1fr auto;
      column-gap: 12px;
      row-gap: 2px;
      align-items: center;
      width: 100%;
      padding: 12px 14px;
      box-sizing: border-box;
      border: 1px solid #e0d8cb;
      border-radius: 10px;
      background: #fff;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .sabor.ativo {
      border-color: var(--cor-marca, #a13337);
      background: var(--cor-marca, #a13337);
    }
    .sabor.ativo .sabor-nome,
    .sabor.ativo .sabor-descricao,
    .sabor.ativo .sabor-preco {
      color: #fff;
    }
    .sabor-nome {
      grid-column: 1;
      font-weight: 600;
      color: #2a2a2a;
    }
    .sabor-descricao {
      grid-column: 1;
      font-size: 12px;
      color: #6b6b6b;
    }
    .sabor-preco {
      grid-column: 2;
      grid-row: 1 / span 2;
      font-size: 15px;
      font-weight: 700;
      color: var(--cor-marca, #a13337);
    }
    .aviso {
      color: #6b6b6b;
    }
    .botao-contorno {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 54px;
      margin-top: 16px;
      box-sizing: border-box;
      border: 1px solid #e0d8cb;
      border-radius: 12px;
      background: #fff;
      color: #2a2a2a;
      font: inherit;
      font-size: 17px;
      font-weight: 600;
      cursor: pointer;
    }
    .botao-contorno:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MontarCalzoneEntregaComponent {
  protected readonly servico = inject(EntregaService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  private readonly tipo: TipoCalzoneEntrega = this.rota.snapshot.paramMap.get('tipo') === 'doce' ? 'doce' : 'salgado';

  protected readonly titulo = signal(this.tipo === 'doce' ? 'Calzones Doces' : 'Calzones Salgados');
  protected readonly produtoId = signal<string | null>(null);
  protected readonly observacao = signal('');

  protected readonly calzonesFiltrados = computed(() => this.servico.calzonesDoTipo(this.tipo));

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
    }
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  protected escolher(id: string): void {
    this.produtoId.set(this.produtoId() === id ? null : id);
  }

  protected adicionar(): void {
    const id = this.produtoId();
    if (!id) {
      return;
    }
    if (this.editando) {
      this.servico.atualizarCalzone(this.editando.id, id, this.observacao().trim() || null);
      this.router.navigateByUrl(ROTAS.entrega.finalizar);
      return;
    }
    this.servico.adicionarCalzone(id, this.observacao().trim() || null);
    this.router.navigateByUrl(ROTAS.entrega.inicio);
  }
}
