import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBike, lucideChefHat, lucideConciergeBell, lucideEye, lucideEyeOff, lucideShieldCheck } from '@ng-icons/lucide';
import { DadosIntegrante, Integrante, PerfilIntegrante } from './equipe.service';

const OPCOES_PERFIL: { valor: PerfilIntegrante; rotulo: string; icone: string }[] = [
  { valor: 'Garçom', rotulo: 'Garçom', icone: 'lucideConciergeBell' },
  { valor: 'Cozinha', rotulo: 'Cozinha', icone: 'lucideChefHat' },
  { valor: 'Delivery', rotulo: 'Delivery', icone: 'lucideBike' },
  { valor: 'Administrador', rotulo: 'Admin', icone: 'lucideShieldCheck' },
];

@Component({
  selector: 'app-integrante-form',
  imports: [ReactiveFormsModule, NgIcon],
  viewProviders: [provideIcons({ lucideBike, lucideChefHat, lucideConciergeBell, lucideEye, lucideEyeOff, lucideShieldCheck })],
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
          <span class="com-olho">
            <input
              [type]="senhaVisivel() ? 'text' : 'password'"
              formControlName="senha"
              [class.senha-atual]="!!integrante()"
              autocomplete="new-password"
              [placeholder]="integrante() ? '••••••••' : 'Mínimo 6 caracteres'"
            />
            <!-- No editar, o olho só aparece depois de digitar uma senha nova: a atual não é guardada em texto. -->
            @if (!integrante() || form.controls.senha.value) {
            <button
              type="button"
              class="olho"
              [attr.aria-label]="senhaVisivel() ? 'Ocultar senha' : 'Mostrar senha'"
              [title]="senhaVisivel() ? 'Ocultar senha' : 'Mostrar senha'"
              (click)="senhaVisivel.set(!senhaVisivel())"
            >
              <ng-icon [name]="senhaVisivel() ? 'lucideEyeOff' : 'lucideEye'" />
            </button>
            }
          </span>
        </label>
      </div>

      <!-- Perfil em cards de seleção, no lugar da lista suspensa. -->
      <div class="campo">
        <span id="rotulo-perfil">Perfil</span>
        <div class="perfis" role="radiogroup" aria-labelledby="rotulo-perfil">
          @for (opcao of opcoesPerfil; track opcao.valor) {
            <button
              type="button"
              role="radio"
              class="perfil"
              [class.ativo]="form.controls.perfil.value === opcao.valor"
              [attr.aria-checked]="form.controls.perfil.value === opcao.valor"
              (click)="form.controls.perfil.setValue(opcao.valor)"
            >
              <ng-icon [name]="opcao.icone" aria-hidden="true" />
              {{ opcao.rotulo }}
            </button>
          }
        </div>
      </div>

      <div class="acoes">
        <button type="button" class="secundario" (click)="cancelar.emit()">Cancelar</button>
        <button type="submit" class="principal" [disabled]="form.invalid">Salvar integrante</button>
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
      font-size: 14px;
      color: #6b6259;
    }
    input {
      width: 100%;
      box-sizing: border-box;
      padding: 12px 14px;
      border: 1px solid #e0d8cb;
      border-radius: 10px;
      font: inherit;
      font-size: 16px;
      color: #2a2a2a;
      background: #fff;
    }
    input:focus {
      outline: none;
      border-color: var(--vinho, #5c1616);
    }
    .linha {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    /* Ícone de mostrar/ocultar dentro do campo, à direita. */
    .com-olho {
      position: relative;
      display: block;
    }
    .com-olho input {
      padding-right: 44px;
    }
    .olho {
      position: absolute;
      top: 50%;
      right: 6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      transform: translateY(-50%);
      border: none;
      border-radius: 8px;
      background: transparent;
      color: #8a8178;
      font-size: 17px;
      cursor: pointer;
    }
    .olho:hover {
      background: var(--creme, #f6f1ea);
      color: var(--vinho, #5c1616);
    }
    .perfis {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 8px;
    }
    .perfil {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      padding: 12px 6px;
      border: 1px solid #e5ddd3;
      border-radius: 10px;
      background: #fff;
      color: #4a4037;
      font: inherit;
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
      transition: border-color 0.15s ease, background-color 0.15s ease;
    }
    .perfil ng-icon {
      font-size: 19px;
      color: #8a8178;
    }
    .perfil:hover:not(.ativo) {
      border-color: #cdbfae;
    }
    .perfil.ativo {
      border: 1.5px solid var(--vinho, #5c1616);
      background: var(--creme, #f6f1ea);
      color: var(--vinho, #5c1616);
    }
    .perfil.ativo ng-icon {
      color: var(--vinho, #5c1616);
    }
    /* Rodapé: divisória sutil e botões com largura natural, à direita. */
    .acoes {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      padding-top: 16px;
      border-top: 1px solid var(--areia, #ede5da);
    }
    .acoes button {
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
      cursor: default;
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
      .linha {
        grid-template-columns: minmax(0, 1fr);
      }
      .perfis {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .acoes button {
        flex: 1;
      }
    }
    /* No editar, os pontinhos parecem uma senha preenchida: sem mexer, ela continua a mesma. */
    .senha-atual::placeholder {
      color: #4a4038;
      letter-spacing: 2px;
      opacity: 1;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IntegranteFormComponent {
  readonly integrante = input<Integrante | null>(null);
  readonly salvar = output<DadosIntegrante>();
  readonly cancelar = output<void>();

  private readonly fb = new FormBuilder();

  protected readonly opcoesPerfil = OPCOES_PERFIL;
  protected readonly senhaVisivel = signal(false);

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
