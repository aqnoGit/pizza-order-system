import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBike, lucideImagePlus, lucideStore } from '@ng-icons/lucide';
import { CategoriaProduto, DadosProduto, Produto, ehPizza } from './cardapio.service';

@Component({
  selector: 'app-produto-form',
  imports: [ReactiveFormsModule, NgIcon],
  template: `
    <form [formGroup]="form" (ngSubmit)="enviar()" class="form">
      <div class="topo-form">
      <!-- Barra de upload: miniatura à esquerda e instruções ao lado. -->
      <label class="foto">
        @if (imagemUrl()) {
          <img [src]="imagemUrl()" alt="Foto do produto" />
        } @else {
          <span class="foto-vazia"><ng-icon name="lucideImagePlus" /></span>
        }
        <span class="foto-textos">
          <strong>Foto</strong>
          <small>{{ imagemUrl() ? 'Clique para trocar (JPG ou PNG)' : 'Clique para enviar (JPG ou PNG)' }}</small>
        </span>
        <input type="file" accept="image/jpeg,image/png,image/webp" class="arquivo-oculto" (change)="escolherImagem($event)" />
      </label>
      @if (erroImagem()) {
        <p style="margin: 0; color: #d32f2f; font-size: 14px">{{ erroImagem() }}</p>
      }

      <div class="disponivel">
        <button
          type="button"
          class="switch"
          role="switch"
          [attr.aria-checked]="disponivelControle.value"
          [class.ligado]="disponivelControle.value"
          (click)="alternar('disponivel')"
        >
          <span></span>
        </button>
        <span class="rotulo-chave">{{ disponivelControle.value ? 'Disponível' : 'Esgotado' }}</span>
      </div>
      </div>

      <label class="campo">
        <span>Nome</span>
        <input formControlName="nome" />
      </label>

      <label class="campo">
        <span>Categoria</span>
        <select formControlName="categoria">
          <option value="Pizza salgada">Pizza salgada</option>
          <option value="Pizza doce">Pizza doce</option>
          <option value="Calzone">Calzone</option>
          <option value="Bebidas">Bebidas</option>
          <option value="Bordas Recheadas">Bordas Recheadas</option>
          <option value="Outros">Outros</option>
        </select>
      </label>

      <label class="campo">
        <span>Descrição</span>
        <textarea formControlName="descricao" rows="2"></textarea>
      </label>

      @if (ehPizza(categoriaAtual)) {
        <fieldset class="precos">
          <legend>Preços por tamanho</legend>
          <div class="linha-precos">
            <label class="campo-preco">
              <span>Média</span>
              <span class="com-prefixo"><i>R$</i><input type="text" inputmode="decimal" placeholder="0,00" formControlName="media" (input)="digitar('media', $event)" /></span>
            </label>
            <label class="campo-preco">
              <span>Grande</span>
              <span class="com-prefixo"><i>R$</i><input type="text" inputmode="decimal" placeholder="0,00" formControlName="grande" (input)="digitar('grande', $event)" /></span>
            </label>
          </div>
        </fieldset>
      } @else {
        <label class="campo">
          <span>Preço</span>
          <span class="com-prefixo caixa"><i>R$</i><input type="text" inputmode="decimal" placeholder="0,00" formControlName="unitario" (input)="digitar('unitario', $event)" /></span>
        </label>
      }

      @if (categoriaAtual === 'Bebidas') {
        <label class="campo">
          <span>Quantidade em estoque</span>
          <input type="number" min="0" step="1" formControlName="estoque" />
        </label>
      }

      <span class="canais-titulo">Oferecido em</span>
      <div class="canais">
        <label class="canal">
          <input type="checkbox" formControlName="salao" />
          <span>Salão</span>
        </label>
        <label class="canal">
          <input type="checkbox" formControlName="online" />
          <span>Delivery</span>
        </label>
        <label class="canal">
          <input type="checkbox" formControlName="cardapioDePontos" />
          <span>Cardápio de pontos</span>
        </label>
      </div>

      <div class="rodape">
        <button type="button" class="secundario" (click)="cancelar.emit()">Cancelar</button>
        <button type="submit" class="principal" [disabled]="!podeSalvar()">
          Salvar
        </button>
      </div>
    </form>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .foto {
      display: flex;
      flex: 1;
      align-items: center;
      gap: 14px;
      min-width: 0;
      padding: 10px 14px 10px 10px;
      border: 1px solid #e5ddd3;
      border-radius: 12px;
      background: var(--creme, #f6f1ea);
      cursor: pointer;
      transition: border-color 0.15s ease;
    }
    .foto:hover {
      border-color: #cdbfae;
    }
    .foto img,
    .foto-vazia {
      flex: none;
      width: 56px;
      height: 56px;
      border-radius: 9px;
      object-fit: cover;
      background: #fff;
    }
    .foto-vazia {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 1px solid #e5ddd3;
      box-sizing: border-box;
      color: var(--vinho, #5c1616);
      font-size: 22px;
    }
    .foto-textos {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .foto-textos strong {
      color: #2a2320;
      font-size: 15px;
      font-weight: 600;
    }
    .foto-textos small {
      margin: 0;
    }
    /* Prefixo R$ fixo dentro dos campos de preço. */
    .com-prefixo {
      display: flex;
      align-items: baseline;
      gap: 6px;
    }
    .com-prefixo i {
      color: #8a8178;
      font-size: 15px;
      font-style: normal;
      font-weight: 500;
    }
    .com-prefixo.caixa {
      padding: 12px 16px;
      border: 1px solid #e0d8cb;
      border-radius: 10px;
      background: #fff;
    }
    .com-prefixo.caixa:focus-within {
      border-color: var(--vinho, #5c1616);
    }
    .com-prefixo.caixa input {
      flex: 1;
      min-width: 0;
      padding: 0;
      border: none;
      outline: none;
      color: #2a2a2a;
    }
    .foto {
      cursor: pointer;
    }
    .arquivo-oculto {
      display: none;
    }
    input[type='number'] {
      appearance: textfield;
      -moz-appearance: textfield;
    }
    input[type='number']::-webkit-inner-spin-button,
    input[type='number']::-webkit-outer-spin-button {
      -webkit-appearance: none;
      margin: 0;
    }
    .alterar-foto {
      display: block;
      color: var(--vinho, #5c1616);
      font-size: 16px;
      font-weight: 600;
    }
    small {
      display: block;
      margin-top: 2px;
      font-size: 13px;
      color: #8a8a8a;
    }
    .campo {
      display: flex;
      flex-direction: column;
      gap: 8px;
      font-size: 15px;
      color: #6b6b6b;
    }
    input,
    select,
    textarea {
      padding: 14px 16px;
      border: 1px solid #e0d8cb;
      border-radius: 10px;
      font: inherit;
      font-size: 17px;
      color: #2a2a2a;
      background: #fff;
    }
    .precos {
      margin: 0;
      padding: 0;
      border: none;
      font-size: 12px;
      color: #6b6b6b;
    }
    .precos legend {
      margin-bottom: 6px;
    }
    .linha-precos {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 10px;
    }
    .campo-preco {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 8px 12px;
      border: 1px solid #e0d8cb;
      border-radius: 8px;
    }
    .campo-preco {
      border-color: #e0d8cb;
    }
    .campo-preco:focus-within {
      border-color: var(--vinho, #5c1616);
    }
    .campo-preco input {
      flex: 1;
      min-width: 0;
      width: 100%;
      padding: 0;
      border: none;
      border-radius: 0;
      outline: none;
      background: transparent;
      font-size: 19px;
      font-weight: 600;
    }
    .disponivel {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }
    .rotulo-chave {
      font-size: 13px;
      color: #8a8a8a;
    }
    .disponivel-antigo {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .disponivel strong {
      font-size: 17px;
    }
    .switch {
      position: relative;
      width: 56px;
      height: 30px;
      padding: 0;
      border: none;
      border-radius: 999px;
      background: #d0c8bb;
      cursor: pointer;
    }
    .switch span {
      position: absolute;
      top: 3px;
      left: 3px;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: #fff;
      transition: transform 0.15s ease;
    }
    .switch.ligado {
      background: var(--vinho, #5c1616);
    }
    .switch.ligado span {
      transform: translateX(26px);
    }
    .canais-titulo {
      display: block;
      font-size: 15px;
      color: #6b6b6b;
    }
    .canais {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .topo-form {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }
    .canal {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 12px 16px;
      border: 1px solid #e0d8cb;
      border-radius: 10px;
      background: #fff;
      color: #2a2a2a;
      font-size: 18px;
      font-weight: 700;
      cursor: pointer;
    }
    .canal:has(input:checked) {
      border-color: var(--vinho, #5c1616);
      background: #fdf6f6;
    }
    .canal ng-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      border-radius: 10px;
      background: #f5ebdc;
      font-size: 24px;
      color: var(--vinho, #5c1616);
    }
    .canal input {
      width: 22px;
      height: 22px;
      margin: 0;
      accent-color: var(--vinho, #5c1616);
    }
    .canal.ativo {
      border-color: #b9dcc0;
      background: #e8f4ea;
      color: #2e7d32;
    }
    /* Rodapé: dois botões compactos lado a lado, alinhados à direita. */
    .rodape {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 4px;
      padding-top: 16px;
      border-top: 1px solid var(--areia, #ede5da);
    }
    .principal,
    .secundario {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      height: 44px;
      padding: 0 20px;
      border-radius: 10px;
      font: inherit;
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
    }
    .principal {
      border: none;
      background: var(--vinho, #5c1616);
      color: #fff;
    }
    .principal:disabled {
      opacity: 0.5;
    }
    .secundario {
      border: 1px solid #e0d8cb;
      background: #fff;
      color: #2a2a2a;
    }
    .secundario:hover {
      background: var(--creme, #f6f1ea);
    }
    @media (max-width: 767px) {
      .rodape > * {
        flex: 1;
      }
    }
  `,
  viewProviders: [provideIcons({ lucideBike, lucideImagePlus, lucideStore })],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProdutoFormComponent {
  readonly produto = input<Produto | null>(null);
  readonly salvar = output<DadosProduto>();
  readonly cancelar = output<void>();

  private readonly fb = new FormBuilder();

  protected readonly imagemUrl = signal<string | null>(null);
  protected readonly erroImagem = signal<string | null>(null);
  protected readonly form = this.fb.nonNullable.group({
    nome: ['', Validators.required],
    categoria: ['Pizza salgada' as CategoriaProduto],
    descricao: [''],
    media: [''],
    grande: [''],
    unitario: [''],
    estoque: [null as number | null],
    disponivel: [true],
    salao: [true],
    online: [true],
    cardapioDePontos: [false],
  });

  protected readonly ehPizza = ehPizza;

  protected get disponivelControle() {
    return this.form.controls.disponivel;
  }

  ngOnInit(): void {
    const produto = this.produto();
    if (produto) {
      this.form.patchValue({
        nome: produto.nome,
        categoria: produto.categoria,
        descricao: produto.descricao,
        media: formatarPreco(produto.precosPizza.media),
        grande: formatarPreco(produto.precosPizza.grande),
        unitario: formatarPreco(produto.precoUnitario),
        estoque: produto.estoque ?? null,
        disponivel: produto.disponivel,
        salao: produto.canais.salao,
        online: produto.canais.online,
        cardapioDePontos: produto.cardapioDePontos ?? false,
      });
      this.imagemUrl.set(produto.imagemUrl);
    }
  }

  protected get categoriaAtual(): CategoriaProduto {
    return this.form.controls.categoria.value;
  }

  protected podeSalvar(): boolean {
    const valor = this.form.getRawValue();
    if (!valor.nome.trim()) {
      return false;
    }
    if (ehPizza(valor.categoria)) {
      return lerPreco(valor.grande) !== null;
    }
    if (valor.categoria === 'Bebidas' && (valor.estoque === null || valor.estoque < 0)) {
      return false;
    }
    return lerPreco(valor.unitario) !== null;
  }

  /** Máscara estilo banco: os dígitos entram da direita para a esquerda (5 → 0,05; 500 → 5,00). */
  protected digitar(campo: 'media' | 'grande' | 'unitario', evento: Event): void {
    const digitos = (evento.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 9);
    const centavos = digitos ? Number(digitos) : 0;
    this.form.controls[campo].setValue(formatarPreco(centavos / 100));
  }

  protected alternar(campo: 'disponivel' | 'salao' | 'online'): void {
    this.form.controls[campo].setValue(!this.form.controls[campo].value);
  }

  protected escolherImagem(evento: Event): void {
    const arquivo = (evento.target as HTMLInputElement).files?.[0];
    if (!arquivo) {
      return;
    }
    if (arquivo.size > LIMITE_IMAGEM_BYTES) {
      this.erroImagem.set('A imagem precisa ter no máximo 2 MB.');
      return;
    }
    this.erroImagem.set(null);
    const leitor = new FileReader();
    leitor.onload = () => {
      this.imagemUrl.set(leitor.result as string);
    };
    leitor.readAsDataURL(arquivo);
  }

  protected enviar(): void {
    const valor = this.form.getRawValue();
    this.salvar.emit({
      nome: valor.nome,
      descricao: valor.descricao,
      categoria: valor.categoria,
      precosPizza: { media: lerPreco(valor.media), grande: lerPreco(valor.grande) },
      precoUnitario: lerPreco(valor.unitario),
      estoque: valor.categoria === 'Bebidas' ? valor.estoque : null,
      canais: { salao: valor.salao, online: valor.online },
      imagemUrl: this.imagemUrl(),
      disponivel: valor.disponivel,
      cardapioDePontos: valor.cardapioDePontos,
    });
  }
}

/** Mostra o preço no formato 00,00. */
function formatarPreco(valor: number | null): string {
  return valor === null ? '' : valor.toFixed(2).replace('.', ',');
}

/** Lê o texto digitado (aceita vírgula ou ponto) e devolve o número, ou null se estiver vazio/inválido. */
function lerPreco(texto: string | null): number | null {
  if (!texto || !texto.trim()) {
    return null;
  }
  const numero = Number(texto.replace(',', '.'));
  return Number.isNaN(numero) ? null : numero;
}

const LIMITE_IMAGEM_BYTES = 2 * 1024 * 1024;
