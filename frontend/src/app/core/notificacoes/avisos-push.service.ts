import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API } from '../config/caminhos';

/**
 * - indisponivel: o navegador não aceita avisos (ex.: iPhone sem o app na tela inicial)
 * - instalar: iPhone/iPad fora do app instalado; precisa adicionar à tela inicial
 * - desligado: dá para ativar
 * - ativo: recebendo avisos
 * - bloqueado: a pessoa negou a permissão; só muda nas configurações do navegador
 */
export type EstadoAvisos = 'indisponivel' | 'instalar' | 'desligado' | 'ativo' | 'bloqueado';

const SERVICE_WORKER = '/sw-avisos.js';

/** Avisos do sistema (Web Push): chegam mesmo com o celular bloqueado ou o app em segundo plano. */
@Injectable({ providedIn: 'root' })
export class AvisosPushService {
  private readonly http = inject(HttpClient);

  readonly estado = signal<EstadoAvisos>('indisponivel');
  readonly ativando = signal(false);

  /** Confere o estado atual e renova a inscrição no servidor, se já estiver ativa. */
  async verificar(): Promise<void> {
    if (!suportado()) {
      this.estado.set(ehIosForaDoApp() ? 'instalar' : 'indisponivel');
      return;
    }
    if (Notification.permission === 'denied') {
      this.estado.set('bloqueado');
      return;
    }
    try {
      const registro = await navigator.serviceWorker.register(SERVICE_WORKER);
      const inscricao = await registro.pushManager.getSubscription();
      if (inscricao && Notification.permission === 'granted') {
        await this.enviarInscricao(inscricao);
        this.estado.set('ativo');
        return;
      }
    } catch {
      // Sem conseguir conferir, deixa a pessoa tentar ativar de novo.
    }
    this.estado.set('desligado');
  }

  /** Pede a permissão e inscreve este celular. Retorna uma mensagem de erro, se não deu. */
  async ativar(): Promise<string | null> {
    if (!suportado()) {
      return 'Este navegador não aceita avisos.';
    }
    this.ativando.set(true);
    try {
      const permissao = await Notification.requestPermission();
      if (permissao !== 'granted') {
        this.estado.set(permissao === 'denied' ? 'bloqueado' : 'desligado');
        return null;
      }
      const { chavePublica } = await firstValueFrom(
        this.http.get<{ chavePublica: string }>(API.push.chavePublica),
      );
      if (!chavePublica) {
        return 'Os avisos ainda não foram configurados no servidor.';
      }
      const registro = await navigator.serviceWorker.register(SERVICE_WORKER);
      await navigator.serviceWorker.ready;
      const inscricao =
        (await registro.pushManager.getSubscription()) ??
        (await registro.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: chaveParaBytes(chavePublica),
        }));
      await this.enviarInscricao(inscricao);
      this.estado.set('ativo');
      return null;
    } catch {
      return 'Não foi possível ativar os avisos. Tente de novo.';
    } finally {
      this.ativando.set(false);
    }
  }

  /** Para de receber avisos neste celular (ao sair do sistema). */
  async desativar(): Promise<void> {
    if (!suportado()) {
      return;
    }
    try {
      const registro = await navigator.serviceWorker.getRegistration(SERVICE_WORKER);
      const inscricao = await registro?.pushManager.getSubscription();
      if (inscricao) {
        const endpoint = inscricao.endpoint;
        await inscricao.unsubscribe();
        await firstValueFrom(this.http.delete(API.push.inscricoes, { params: { endpoint } }));
      }
    } catch {
      // O servidor apaga sozinho as inscrições que o navegador cancelou.
    }
    this.estado.set('desligado');
  }

  private async enviarInscricao(inscricao: PushSubscription): Promise<void> {
    const dados = inscricao.toJSON();
    await firstValueFrom(
      this.http.post(API.push.inscricoes, {
        endpoint: inscricao.endpoint,
        p256dh: dados.keys?.['p256dh'],
        auth: dados.keys?.['auth'],
      }),
    );
  }
}

function suportado(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function ehIosForaDoApp(): boolean {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const instalado = window.matchMedia?.('(display-mode: standalone)').matches;
  return ios && !instalado;
}

export function chaveParaBytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64Url + '='.repeat((4 - (base64Url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const texto = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(texto.length));
  for (let i = 0; i < texto.length; i++) {
    bytes[i] = texto.charCodeAt(i);
  }
  return bytes;
}
