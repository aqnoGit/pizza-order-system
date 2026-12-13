import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { formatarHoraDigitada, formatarHoraMinuto, lerHoraMinuto } from '../../shared/util/data';

const LIMITE_MIN = 300;

@Component({
  selector: 'app-campo-tempo',
  template: `
    <label>
      <span>{{ rotulo() }}</span>
      <input
        type="text"
        size="1"
        inputmode="numeric"
        placeholder="00:00"
        [value]="formatar(minutos())"
        (focus)="selecionar($event)"
        (input)="digitar($event)"
        (blur)="concluir($event)"
        (keydown.enter)="sairDoCampo($event)"
      />
    </label>
  `,
  styles: `
    :host {
      display: block;
    }
    span {
      display: block;
      margin-bottom: 4px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      white-space: nowrap;
      color: #6b6b6b;
    }
    input {
      width: 100%;
      height: 36px;
      box-sizing: border-box;
      padding: 0 10px;
      text-align: center;
      border: 1px solid #d9d0c2;
      border-radius: 8px;
      outline: none;
      background: #fff;
      font: inherit;
      font-size: 15px;
      color: #2a2a2a;
    }
    input:focus {
      border-color: var(--cor-marca, #a13337);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CampoTempoComponent {
  readonly rotulo = input.required<string>();
  readonly minutos = input.required<number>();
  readonly alterado = output<number>();

  protected readonly formatar = formatarHoraMinuto;

  protected selecionar(evento: Event): void {
    (evento.target as HTMLInputElement).select();
  }

  protected digitar(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    campo.value = formatarHoraDigitada(campo.value);
  }

  protected sairDoCampo(evento: Event): void {
    (evento.target as HTMLInputElement).blur();
  }

  protected concluir(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const digitado = lerHoraMinuto(campo.value);
    const novo = digitado > 0 ? Math.min(digitado, LIMITE_MIN) : this.minutos();
    campo.value = formatarHoraMinuto(novo);
    if (novo !== this.minutos()) {
      this.alterado.emit(novo);
    }
  }
}
