import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ROTA_LOGIN, rotaInicialDoPerfil } from '../../core/auth/perfil';
import { CredenciaisLogin, LoginFormComponent } from '../../shared/login-form/login-form.component';

export const MENSAGEM_LOGIN_INVALIDO = 'Usuário ou senha inválidos.';
const MENSAGEM_CONTA_BLOQUEADA = 'Conta bloqueada por 15 minutos após 3 tentativas erradas. Tente mais tarde.';
export const SUBTITULO_LOGIN = 'Entre com usuário e senha para acessar o sistema';

@Component({
  selector: 'app-login',
  imports: [LoginFormComponent],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly rotaAtual = inject(ActivatedRoute);

  protected readonly subtitulo = SUBTITULO_LOGIN;
  protected readonly erro = signal<string | null>(null);
  protected readonly enviando = signal(false);
  protected readonly demorando = signal(false);
  private temporizadorDemora: ReturnType<typeof setTimeout> | null = null;

  protected entrar(credenciais: CredenciaisLogin): void {
    this.erro.set(null);
    this.enviando.set(true);
    this.demorando.set(false);
    this.temporizadorDemora = setTimeout(() => this.demorando.set(true), 5000);
    this.authService.loginFuncionario(credenciais).subscribe({
      next: () => {
        this.pararAviso();
        this.redirecionarPeloPerfil();
      },
      error: (erro: HttpErrorResponse) => {
        this.pararAviso();
        this.enviando.set(false);
        this.erro.set(erro.status === 423 ? MENSAGEM_CONTA_BLOQUEADA : MENSAGEM_LOGIN_INVALIDO);
      },
    });
  }

  private pararAviso(): void {
    if (this.temporizadorDemora !== null) {
      clearTimeout(this.temporizadorDemora);
      this.temporizadorDemora = null;
    }
    this.demorando.set(false);
  }

  private redirecionarPeloPerfil(): void {
    const retorno = this.rotaAtual.snapshot.queryParamMap.get('retorno');
    if (retorno && retorno.startsWith('/') && !retorno.startsWith('//') && !retorno.startsWith(ROTA_LOGIN)) {
      this.router.navigateByUrl(retorno);
      return;
    }
    const perfil = this.authService.perfilAtual();
    this.router.navigateByUrl(perfil ? rotaInicialDoPerfil(perfil) : ROTA_LOGIN);
  }
}
