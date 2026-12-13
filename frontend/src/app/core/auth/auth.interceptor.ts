import { API } from '../config/caminhos';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { CHAVE_TOKEN } from './auth.service';
import { ROTA_LOGIN } from './perfil';

export const authInterceptor: HttpInterceptorFn = (requisicao, proximo) => {
  const router = inject(Router);
  const token = localStorage.getItem(CHAVE_TOKEN);
  // Entrar e criar conta não levam token: um 401 ali é "dados errados" ou "sem conta", não sessão expirada.
  const ehLogin = requisicao.url.startsWith(`${API.base}/auth/`);
  const deveAutenticar =
    !!token && !ehLogin && requisicao.url.startsWith(API.base) && !requisicao.headers.has('Authorization');
  const comToken = deveAutenticar
    ? requisicao.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : requisicao;
  return proximo(comToken).pipe(
    catchError((erro: HttpErrorResponse) => {
      // Sessão expirada: volta ao login e, depois de entrar, retorna para a tela em que estava.
      if (erro.status === 401 && deveAutenticar && !router.url.startsWith(ROTA_LOGIN)) {
        localStorage.removeItem(CHAVE_TOKEN);
        router.navigate([ROTA_LOGIN], { queryParams: { retorno: router.url } });
      }
      return throwError(() => erro);
    }),
  );
};
