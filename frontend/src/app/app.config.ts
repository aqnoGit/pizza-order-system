import { LOCALE_ID, ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withNavigationErrorHandler, withViewTransitions } from '@angular/router';
import { routes } from './app.routes';
import { animarRota } from './core/config/transicao-telas';
import { abrirVersaoNova } from './core/config/versao-nova';
import { authInterceptor } from './core/auth/auth.interceptor';

registerLocaleData(localePt);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    provideRouter(
      routes,
      withViewTransitions({ skipInitialTransition: true, onViewTransitionCreated: animarRota }),
      withNavigationErrorHandler(abrirVersaoNova),
    ),
    provideHttpClient(withInterceptors([authInterceptor])),
  ]
};
