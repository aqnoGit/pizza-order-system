import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

@Component({
  selector: 'app-campo-observacao',
  template: `
    <label class="rotulo" [attr.for]="id">{{ rotulo() }}</label>
    <textarea
      [id]="id"
      rows="3"
      [attr.maxlength]="limite()"
      [value]="valor()"
      (input)="valor.set(texto($event))"
    ></textarea>
    <small class="contagem">{{ valor().length }}/{{ limite() }}</small>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .rotulo {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #6b6b6b;
    }
    textarea {
      min-height: 88px;
      padding: 10px 12px;
      box-sizing: border-box;
      border: 1px solid #d9d0c2;
      border-radius: 10px;
      background: #fff;
      font: inherit;
      font-size: 15px;
      resize: none;
    }
    textarea:focus {
      outline: none;
      border-color: var(--cor-marca, #a13337);
    }
    .contagem {
      align-self: flex-end;
      margin-top: -4px;
      font-size: 12px;
      color: #8a8a8a;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CampoObservacaoComponent {
  private static proximoId = 0;

  readonly valor = model('');
  readonly rotulo = input('Observação');
  readonly limite = input(140);

  protected readonly id = `observacao-${CampoObservacaoComponent.proximoId++}`;

  protected texto(evento: Event): string {
    return (evento.target as HTMLTextAreaElement).value;
  }
}
