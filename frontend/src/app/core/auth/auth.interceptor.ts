import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { CHAVE_TOKEN } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (requisicao, proximo) => {
  const token = localStorage.getItem(CHAVE_TOKEN);
  if (!token || !requisicao.url.startsWith(environment.apiUrl)) {
    return proximo(requisicao);
  }
  return proximo(requisicao.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
