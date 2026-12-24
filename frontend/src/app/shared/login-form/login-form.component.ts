import { ChangeDetectionStrategy, Component, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleHelp, lucideEye, lucideEyeOff, lucideLock, lucideShieldCheck, lucideUser } from '@ng-icons/lucide';
import { TresPontosComponent } from '../tres-pontos/tres-pontos.component';
import { saudacaoPorHora } from '../util/saudacao';

export interface CredenciaisLogin {
  usuario: string;
  senha: string;
}

export const VERSAO_APLICACAO = '1.0v';

@Component({
  selector: 'app-login-form',
  imports: [ReactiveFormsModule, NgIcon, TresPontosComponent],
  viewProviders: [provideIcons({ lucideUser, lucideLock, lucideEye, lucideEyeOff, lucideCircleHelp, lucideShieldCheck })],
  templateUrl: './login-form.component.html',
  styleUrl: './login-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Mesmas cores e fontes do painel (vinho, creme, Fraunces e DM Sans).
  host: { class: 'admin' },
})
export class LoginFormComponent {
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly subtitulo = input.required<string>();
  readonly erro = input<string | null>(null);
  readonly enviando = input(false);
  readonly demorando = input(false);
  readonly enviar = output<CredenciaisLogin>();

  protected readonly saudacao = saudacaoPorHora(new Date().getHours());
  protected readonly versao = VERSAO_APLICACAO;
  protected readonly senhaVisivel = signal(false);
  /** Avisos de campo vazio: aparecem ao tentar entrar e somem assim que a pessoa digita. */
  protected readonly faltaUsuario = signal(false);
  protected readonly faltaSenha = signal(false);
  private readonly campoUsuario = viewChild<ElementRef<HTMLInputElement>>('campoUsuario');
  private readonly campoSenha = viewChild<ElementRef<HTMLInputElement>>('campoSenha');
  protected readonly formulario = this.formBuilder.group({
    usuario: ['', Validators.required],
    senha: ['', Validators.required],
  });

  constructor() {
    this.formulario.controls.usuario.valueChanges.subscribe(() => this.faltaUsuario.set(false));
    this.formulario.controls.senha.valueChanges.subscribe(() => this.faltaSenha.set(false));
  }

  protected alternarSenhaVisivel(): void {
    this.senhaVisivel.update((visivel) => !visivel);
  }

  protected entrar(): void {
    // O navegador só entrega à página o usuário e a senha salvos depois de um clique: copia o que
    // ele preencheu e ainda não tinha chegado ao formulário.
    const usuario = this.campoUsuario()?.nativeElement.value;
    const senha = this.campoSenha()?.nativeElement.value;
    if (usuario && !this.formulario.controls.usuario.value) {
      this.formulario.controls.usuario.setValue(usuario);
    }
    if (senha && !this.formulario.controls.senha.value) {
      this.formulario.controls.senha.setValue(senha);
    }
    this.faltaUsuario.set(!this.formulario.controls.usuario.value.trim());
    this.faltaSenha.set(!this.formulario.controls.senha.value);
    if (this.formulario.invalid || this.faltaUsuario()) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviar.emit(this.formulario.getRawValue());
  }
}
