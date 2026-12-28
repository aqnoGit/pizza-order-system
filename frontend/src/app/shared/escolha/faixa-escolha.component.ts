import { ChangeDetectionStrategy, Component, ElementRef, input, model, signal, viewChild } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch, lucideX } from '@ng-icons/lucide';

@Component({
  selector: 'app-faixa-escolha',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideSearch, lucideX })],
  template: `
    @if (titulo()) {
      <strong class="titulo">{{ titulo() }}</strong>
    }
    <div class="linha">
      <span class="subtitulo">{{ subtitulo() }}</span>
      <span class="selo">{{ escolhidos() }} / {{ maximo() }}</span>
      <button type="button" class="lupa" [attr.aria-label]="buscando() ? 'Fechar busca' : 'Buscar'" (click)="alternarBusca()">
        <ng-icon [name]="buscando() ? 'lucideX' : 'lucideSearch'" />
      </button>
    </div>
    @if (buscando()) {
      <input
        #campo
        type="search"
        class="busca"
        [placeholder]="placeholderBusca()"
        [value]="busca()"
        (input)="busca.set(valor($event))"
      />
    }
  `,
  styles: `
    :host {
      position: sticky;
      top: var(--altura-titulo-fixo, 46px);
      z-index: 2;
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin: 0 -16px;
      padding: 12px 16px;
      background: #f4f1ec;
    }
    .titulo {
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      color: #2a2a2a;
    }
    .linha {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .subtitulo {
      flex: 1;
      font-size: 13px;
      color: #6b6b6b;
    }
    .selo {
      display: inline-flex;
      align-items: center;
      height: 24px;
      padding: 0 8px;
      border-radius: 6px;
      background: #6b6b6b;
      color: #fff;
      font-size: 11px;
      font-weight: 700;
    }
    .lupa {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      margin-left: 2px;
      border: none;
      background: none;
      color: #6b6b6b;
      font-size: 20px;
      cursor: pointer;
    }
    .busca {
      height: 44px;
      padding: 0 12px;
      box-sizing: border-box;
      border: 1px solid #d9d0c2;
      border-radius: 10px;
      background: #fff;
      font: inherit;
      font-size: 15px;
    }
    .busca:focus {
      outline: none;
      border-color: var(--cor-marca, #5c1616);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FaixaEscolhaComponent {
  readonly titulo = input('');
  readonly subtitulo = input('');
  readonly escolhidos = input(0);
  readonly maximo = input(1);
  readonly placeholderBusca = input('Buscar pelo nome');
  readonly busca = model('');

  protected readonly buscando = signal(false);
  private readonly campo = viewChild<ElementRef<HTMLInputElement>>('campo');

  protected alternarBusca(): void {
    const abrir = !this.buscando();
    this.buscando.set(abrir);
    if (abrir) {
      setTimeout(() => this.campo()?.nativeElement.focus());
    } else {
      this.busca.set('');
    }
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }
}
