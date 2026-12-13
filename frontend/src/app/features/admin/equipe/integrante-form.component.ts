import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DadosIntegrante, Integrante } from './equipe.service';

@Component({
  selector: 'app-integrante-form',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="enviar()" class="form">
      <label class="campo">
        <span>Nome</span>
        <input formControlName="nome" />
      </label>

      <div class="linha">
        <label class="campo">
          <span>Usuário</span>
          <input formControlName="usuario" autocomplete="off" />
        </label>
        <label class="campo">
          <span>Senha</span>
          <input type="password" formControlName="senha" autocomplete="new-password" placeholder="Mínimo 6 caracteres" />
        </label>
      </div>

      <div class="linha">
        <label class="campo">
          <span>Perfil</span>
          <select formControlName="perfil">
            <option value="Administrador">Administrador</option>
            <option value="Garçom">Garçom</option>
            <option value="Cozinha">Cozinha</option>
            <option value="Delivery">Delivery</option>
          </select>
        </label>
      </div>

      <div class="acoes">
        <button type="button" class="secundario" (click)="cancelar.emit()">Cancelar</button>
        <button type="submit" class="principal" [disabled]="form.invalid">Salvar</button>
      </div>
    </form>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .campo {
      display: flex;
      flex-direction: column;
      gap: 8px;
      font-size: 15px;
      color: #6b6b6b;
    }
    input,
    select {
      padding: 14px 16px;
      border: 1px solid #e0d8cb;
      border-radius: 10px;
      font: inherit;
      font-size: 17px;
      color: #2a2a2a;
      background: #fff;
    }
    .linha {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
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
      top: 4px;
      left: 4px;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: #fff;
      transition: transform 0.15s ease;
    }
    .switch.ligado {
      background: #7a1b22;
    }
    .switch.ligado span {
      transform: translateX(26px);
    }
    button {
      height: 56px;
      border-radius: 10px;
      font-size: 18px;
      font-weight: 600;
      cursor: pointer;
    }
    @media (max-width: 767px) {
      .linha {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .acoes {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .principal {
      border: none;
      background: #7a1b22;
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
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IntegranteFormComponent {
  readonly integrante = input<Integrante | null>(null);
  readonly salvar = output<DadosIntegrante>();
  readonly cancelar = output<void>();

  private readonly fb = new FormBuilder();

  protected readonly form = this.fb.nonNullable.group({
    nome: ['', Validators.required],
    usuario: ['', Validators.required],
    senha: [''],
    perfil: ['Garçom' as DadosIntegrante['perfil'], Validators.required],
    ativo: [true],
  });

  ngOnInit(): void {
    const atual = this.integrante();
    if (atual) {
      this.form.patchValue({ nome: atual.nome, usuario: atual.usuario, perfil: atual.perfil, ativo: atual.ativo });
    } else {
      this.form.controls.senha.setValidators([Validators.required, Validators.minLength(6)]);
      this.form.controls.senha.updateValueAndValidity();
    }
  }

  protected enviar(): void {
    this.salvar.emit(this.form.getRawValue());
  }
}
