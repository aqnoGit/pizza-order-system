import { inject } from '@angular/core';
import { NavigationError } from '@angular/router';
import { SnackbarService } from '../../shared/snackbar/snackbar.service';

const CHAVE_ULTIMA_RECARGA = 'app.recarga-versao';
const INTERVALO_MINIMO_MS = 15_000;

/** Mensagens do Chrome, Firefox e Safari quando o arquivo de uma tela não carrega. */
const ARQUIVO_NAO_CARREGOU = /dynamically imported module|importing a module script failed|valid javascript mime type|loading chunk/i;

/**
 * Cada publicação troca o nome dos arquivos das telas. Quem estava com o app aberto pediria um arquivo que
 * não existe mais, e o toque não faria nada: aqui a página é recarregada já no endereço pedido, com a versão nova.
 */
export function abrirVersaoNova({ error, url }: NavigationError): void {
  const mensagem = error instanceof Error ? error.message : String(error);
  if (!ARQUIVO_NAO_CARREGOU.test(mensagem)) {
    return;
  }
  // Sem internet, recarregar só levaria a uma página de erro do navegador.
  if (!navigator.onLine || recarregouAgoraHaPouco()) {
    inject(SnackbarService).mostrar('Não foi possível abrir, confira sua internet e tente de novo');
    return;
  }
  window.location.assign(url);
}

/** Evita recarregar sem parar se o problema não for a versão. */
function recarregouAgoraHaPouco(): boolean {
  try {
    const ultima = Number(sessionStorage.getItem(CHAVE_ULTIMA_RECARGA) ?? 0);
    if (Date.now() - ultima < INTERVALO_MINIMO_MS) {
      return true;
    }
    sessionStorage.setItem(CHAVE_ULTIMA_RECARGA, String(Date.now()));
    return false;
  } catch {
    return false;
  }
}
