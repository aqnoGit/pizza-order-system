import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * Campo de valor em reais no padrão do cardápio: máscara estilo banco
 * (os dígitos entram da direita para a esquerda: 5 → 0,05; 500 → 5,00).
 */
@Component({
  selector: 'app-campo-valor',
  template: `
    <label class="campo-valor">
      <span>{{ rotulo() }}@if (obrigatorio()) { <b class="obrigatorio">*</b> }</span>
      <input type="text" inputmode="decimal" placeholder="0,00" [value]="valor()" (input)="digitar($event)" />
    </label>
  `,
  styles: `
    .campo-valor {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 8px 12px;
      border: 1px solid #e0d8cb;
      border-radius: 8px;
      background: #fff;
    }
    .campo-valor:focus-within {
      border-color: var(--vinho, #5c1616);
    }
    .campo-valor span {
      font-size: 12px;
      color: #6b6b6b;
    }
    .obrigatorio {
      color: #b3261e;
      font-weight: 700;
    }
    .campo-valor input {
      width: 100%;
      padding: 0;
      border: none;
      border-radius: 0;
      outline: none;
      background: transparent;
      font: inherit;
      font-size: 19px;
      font-weight: 600;
      color: #2a2a2a;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CampoValorComponent {
  readonly rotulo = input.required<string>();
  readonly valor = input<string>('');
  readonly obrigatorio = input(false);
  readonly alterado = output<string>();

  protected digitar(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const digitos = campo.value.replace(/\D/g, '').slice(0, 9);
    const centavos = digitos ? Number(digitos) : 0;
    const texto = (centavos / 100).toFixed(2).replace('.', ',');
    campo.value = texto;
    this.alterado.emit(texto);
  }
}
