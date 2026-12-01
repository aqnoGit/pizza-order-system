import { ROTAS } from '../../core/config/caminhos';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MoedaPipe } from '../../shared/moeda.pipe';
import { ToggleComponent } from '../../shared/admin-ui/toggle.component';
import { TamanhoEntrega, TipoPizzaEntrega } from './dados';
import { EntregaService } from './entrega.service';

@Component({
  selector: 'app-montar-pizza-entrega',
  imports: [MoedaPipe, ToggleComponent],
  template: `
    <h1 class="titulo">{{ titulo() }}</h1>

    <div class="montador">
      <span class="rotulo-campo">Tamanho</span>
      <div class="tamanhos">
        <div class="opcao-tamanho">
          <button type="button" class="tamanho" [class.ativo]="tamanho() === 'MEDIA'" (click)="escolherTamanho('MEDIA')">Média</button>
          <small>(6 fatias)</small>
        </div>
        <div class="opcao-tamanho">
          <button type="button" class="tamanho" [class.ativo]="tamanho() === 'GRANDE'" (click)="escolherTamanho('GRANDE')">Grande</button>
          <small>(8 fatias)</small>
        </div>
      </div>


      <span class="rotulo-campo">Até 2 sabores</span>
      <input
        type="search"
        class="busca-sabor"
        placeholder="Buscar sabor pelo nome"
        [value]="buscaSabor()"
        (input)="buscaSabor.set(valor($event))"
      />
      <ul class="sabores">
        @for (sabor of saboresFiltrados(); track sabor.produtoId) {
          <li>
            <button
              type="button"
              class="sabor"
              [class.ativo]="saboresIds().includes(sabor.produtoId)"
              [disabled]="bloqueado(sabor.produtoId)"
              (click)="alternarSabor(sabor.produtoId)"
            >
              <span class="sabor-nome">{{ sabor.nome }}</span>
              @if (sabor.descricao) {
                <span class="sabor-descricao">{{ sabor.descricao }}</span>
              }
              <span class="sabor-preco">{{ sabor.preco | moeda }}</span>
            </button>
          </li>
        } @empty {
          <li class="aviso">Nenhum sabor encontrado.</li>
        }
      </ul>

      @if (servico.bordas().length > 0) {
        <div class="linha-borda">
          <span class="rotulo-campo">Borda recheada</span>
          <app-toggle [ligado]="bordaMarcada()" [comRotulo]="false" (alterado)="alternarBordaMarcada($event)" />
        </div>
        @if (bordaMarcada()) {
          <ul class="opcoes-borda">
            @for (borda of servico.bordas(); track borda.id) {
              <li>
                <label>
                  <input type="radio" name="borda" [checked]="bordaId() === borda.id" (change)="definirBorda(borda.id)" />
                  <span>{{ borda.nome }}</span>
                  <em>+ {{ borda.preco | moeda }}</em>
                </label>
              </li>
            }
          </ul>
        }
      }
      <span class="rotulo-campo">Observação</span>
      <input
        type="text"
        class="busca-sabor"
        placeholder="Ex.: sem cebola, borda recheada"
        [value]="observacao()"
        (input)="observacao.set(valor($event))"
      />

      <button
        type="button"
        class="botao-contorno"
        [disabled]="saboresIds().length === 0 || (bordaMarcada() && !bordaId())"
        (click)="adicionar()"
      >
        {{ editando ? 'Salvar' : 'Adicionar pizza' }} ({{ precoMontagem() | moeda }})
      </button>
    </div>
  `,
  styles: `
    .titulo {
      margin: 0 0 12px;
      font-family: var(--fonte-titulo, serif);
      font-size: 26px;
      font-weight: 400;
    }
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
    .montador {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-top: 8px;
      padding-bottom: 40px;
    }
    .rotulo-campo {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #6b6b6b;
    }
    .tamanhos {
      display: flex;
      gap: 8px;
    }
    .opcao-tamanho {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 4px;
      align-items: center;
    }
    .opcao-tamanho small {
      font-size: 12px;
      color: #6b6b6b;
    }
    .tamanho {
      width: 100%;
      height: 44px;
      box-sizing: border-box;
      border: 1px solid #d9d0c2;
      border-radius: 10px;
      background: #fff;
      font: inherit;
      font-size: 15px;
      color: #2a2a2a;
      cursor: pointer;
    }
    .tamanho.ativo {
      border-color: var(--cor-marca, #a13337);
      background: var(--cor-marca, #a13337);
      color: #fff;
    }
    .opcoes-borda {
      display: grid;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .opcoes-borda label {
      display: grid;
      grid-template-columns: auto 1fr auto;
      align-items: center;
      gap: 10px;
      padding: 12px 14px;
      border: 1px solid #e0d8cb;
      border-radius: 10px;
      background: #fff;
      cursor: pointer;
    }
    .opcoes-borda input {
      width: 18px;
      height: 18px;
      margin: 0;
      accent-color: var(--cor-marca, #a13337);
    }
    .opcoes-borda em {
      font-style: normal;
      font-weight: 700;
      color: var(--cor-marca, #a13337);
    }
    .linha-borda {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .marca-borda {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 15px;
      color: #2a2a2a;
      cursor: pointer;
    }
    .marca-borda input {
      width: 18px;
      height: 18px;
      margin: 0;
      accent-color: var(--cor-marca, #a13337);
    }
    .busca-sabor {
      height: 44px;
      padding: 0 12px;
      box-sizing: border-box;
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
      margin: 0;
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
    .sabor:disabled {
      opacity: 0.45;
      cursor: not-allowed;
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
export class MontarPizzaEntregaComponent {
  protected readonly servico = inject(EntregaService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  private readonly tipo: TipoPizzaEntrega = this.rota.snapshot.paramMap.get('tipo') === 'doce' ? 'doce' : 'salgada';

  protected readonly titulo = signal(this.tipo === 'doce' ? 'Pizza Doce' : 'Pizza Salgada');
  protected readonly tamanho = signal<TamanhoEntrega>('MEDIA');
  protected readonly saboresIds = signal<string[]>([]);
  protected readonly bordaMarcada = signal(false);
  protected readonly bordaId = signal<string | null>(null);
  protected readonly observacao = signal('');
  protected readonly buscaSabor = signal('');

  protected readonly saboresFiltrados = computed(() => {
    const termo = semAcento(this.buscaSabor().trim());
    return this.servico
      .saboresDoTipo(this.tipo, this.tamanho())
      .filter((sabor) => !termo || semAcento(sabor.nome).includes(termo) || semAcento(sabor.descricao ?? '').includes(termo));
  });

  protected readonly precoMontagem = computed(() =>
    this.saboresIds().length ? this.servico.precoPizza(this.tamanho(), this.saboresIds(), this.bordaId()) : 0,
  );

  protected readonly editando = this.servico.pizzaPorId(this.rota.snapshot.queryParamMap.get('editar') ?? '') ?? null;

  constructor() {
    if (this.servico.linhas().length === 0) {
      this.servico.carregarCardapio();
    }
    if (this.editando) {
      this.tamanho.set(this.editando.tamanho);
      this.saboresIds.set([...this.editando.saboresIds]);
      this.bordaMarcada.set(this.editando.bordaId !== null);
      this.bordaId.set(this.editando.bordaId);
      this.observacao.set(this.editando.observacao ?? '');
    }
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  protected bloqueado(produtoId: string): boolean {
    return !this.saboresIds().includes(produtoId) && this.saboresIds().length >= 2;
  }

  protected escolherTamanho(tamanho: TamanhoEntrega): void {
    if (this.tamanho() !== tamanho) {
      this.tamanho.set(tamanho);
      this.saboresIds.set([]);
    }
  }

  protected alternarBordaMarcada(marcada: boolean): void {
    this.bordaMarcada.set(marcada);
    if (!marcada) {
      this.bordaId.set(null);
    }
  }

  protected definirBorda(id: string): void {
    this.bordaId.set(id);
  }

  protected alternarSabor(produtoId: string): void {
    this.saboresIds.update((ids) => {
      if (ids.includes(produtoId)) {
        return ids.filter((id) => id !== produtoId);
      }
      return ids.length >= 2 ? ids : [...ids, produtoId];
    });
  }

  protected adicionar(): void {
    if (this.saboresIds().length === 0) {
      return;
    }
    const montagem = {
      tamanho: this.tamanho(),
      saboresIds: this.saboresIds(),
      bordaId: this.bordaMarcada() ? this.bordaId() : null,
      observacao: this.observacao().trim() || null,
    };
    if (this.editando) {
      this.servico.atualizarPizza(this.editando.id, montagem);
      this.router.navigateByUrl(ROTAS.entrega.finalizar);
      return;
    }
    this.servico.adicionarPizza(montagem);
    this.router.navigateByUrl(ROTAS.entrega.inicio);
  }
}

function semAcento(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}
