import { Injectable, signal } from '@angular/core';

/*
 * Impressora térmica por Bluetooth (BLE) direto do navegador, sem app de terceiro.
 * Funciona no Chrome do Android (e no app da equipe instalado). O iPhone não tem
 * Bluetooth no navegador: lá `disponivel` é falso e a tela usa a impressão comum.
 */

// Tipos mínimos da Web Bluetooth (o TypeScript não traz por padrão).
interface CaracteristicaBle {
  properties: { write: boolean; writeWithoutResponse: boolean };
  writeValueWithResponse(dados: BufferSource): Promise<void>;
  writeValueWithoutResponse(dados: BufferSource): Promise<void>;
}
interface ServicoBle {
  getCharacteristics(): Promise<CaracteristicaBle[]>;
}
interface ServidorGatt {
  connected: boolean;
  connect(): Promise<ServidorGatt>;
  getPrimaryServices(): Promise<ServicoBle[]>;
}
interface DispositivoBle extends EventTarget {
  id: string;
  name?: string;
  gatt?: ServidorGatt;
}
interface BluetoothNavegador {
  requestDevice(opcoes: { acceptAllDevices: boolean; optionalServices: (string | number)[] }): Promise<DispositivoBle>;
  getDevices?(): Promise<DispositivoBle[]>;
}

/** Serviços BLE usados pelas impressoras térmicas chinesas (GoldenSky, Goojprt, MTP, Xprinter...). */
const SERVICOS_IMPRESSORA: (string | number)[] = [
  0x18f0,
  0xff00,
  0xffe0,
  0xfff0,
  0xae30,
  0xfee7,
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
];

const CHAVE_IMPRESSORA = 'impressora-bluetooth';
/** Pedaço enviado por vez; pequeno para caber no buffer das impressoras baratas. */
const TAMANHO_PEDACO = 100;
const PAUSA_ENTRE_PEDACOS_MS = 25;

const esperar = (ms: number) => new Promise((resolver) => setTimeout(resolver, ms));

@Injectable({ providedIn: 'root' })
export class ImpressoraBluetoothService {
  private dispositivo: DispositivoBle | null = null;
  private caracteristica: CaracteristicaBle | null = null;

  /** Nome da última impressora usada neste aparelho. */
  readonly nome = signal<string | null>(localStorage.getItem(CHAVE_IMPRESSORA));

  /** Verdadeiro quando o navegador tem Bluetooth (Chrome no Android). */
  get disponivel(): boolean {
    return typeof navigator !== 'undefined' && 'bluetooth' in navigator && window.isSecureContext;
  }

  private get bluetooth(): BluetoothNavegador {
    return (navigator as unknown as { bluetooth: BluetoothNavegador }).bluetooth;
  }

  /**
   * Envia os bytes ESC/POS para a impressora. Na primeira vez (ou se a conexão caiu e o
   * aparelho não lembra dela) abre a lista do celular para escolher a impressora; por isso
   * precisa ser chamado a partir de um toque do usuário.
   */
  async imprimir(bytes: Uint8Array): Promise<void> {
    const caracteristica = await this.conectar();
    for (let inicio = 0; inicio < bytes.length; inicio += TAMANHO_PEDACO) {
      const pedaco = bytes.slice(inicio, inicio + TAMANHO_PEDACO);
      if (caracteristica.properties.writeWithoutResponse) {
        await caracteristica.writeValueWithoutResponse(pedaco);
        await esperar(PAUSA_ENTRE_PEDACOS_MS);
      } else {
        await caracteristica.writeValueWithResponse(pedaco);
      }
    }
  }

  /** Esquece a impressora atual; a próxima impressão abre a lista para escolher outra. */
  esquecer(): void {
    this.dispositivo = null;
    this.caracteristica = null;
    localStorage.removeItem(CHAVE_IMPRESSORA);
    this.nome.set(null);
  }

  private async conectar(): Promise<CaracteristicaBle> {
    if (this.caracteristica && this.dispositivo?.gatt?.connected) {
      return this.caracteristica;
    }
    const conhecido = this.dispositivo ?? (await this.dispositivoLembrado());
    if (!conhecido) {
      return this.abrir(await this.escolher());
    }
    try {
      return await this.abrir(conhecido);
    } catch (erro) {
      // A impressora lembrada pode ter sido desligada ou trocada: no próximo toque abre a lista.
      this.esquecer();
      throw erro;
    }
  }

  private async abrir(dispositivo: DispositivoBle): Promise<CaracteristicaBle> {
    const servidor = await dispositivo.gatt?.connect();
    if (!servidor) {
      throw new Error('Impressora sem conexão Bluetooth');
    }
    const caracteristica = await this.caracteristicaDeEscrita(servidor);
    this.dispositivo = dispositivo;
    this.caracteristica = caracteristica;
    dispositivo.addEventListener('gattserverdisconnected', () => (this.caracteristica = null), { once: true });
    const nome = dispositivo.name || 'Impressora';
    localStorage.setItem(CHAVE_IMPRESSORA, nome);
    this.nome.set(nome);
    return caracteristica;
  }

  private async escolher(): Promise<DispositivoBle> {
    return this.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: SERVICOS_IMPRESSORA });
  }

  /** Impressora já autorizada neste aparelho (quando o Chrome permite lembrar). */
  private async dispositivoLembrado(): Promise<DispositivoBle | null> {
    const nome = this.nome();
    if (!nome || !this.bluetooth.getDevices) {
      return null;
    }
    try {
      const dispositivos = await this.bluetooth.getDevices();
      return dispositivos.find((d) => d.name === nome) ?? null;
    } catch {
      return null;
    }
  }

  private async caracteristicaDeEscrita(servidor: ServidorGatt): Promise<CaracteristicaBle> {
    for (const servico of await servidor.getPrimaryServices()) {
      let caracteristicas: CaracteristicaBle[];
      try {
        caracteristicas = await servico.getCharacteristics();
      } catch {
        continue;
      }
      const escrita = caracteristicas.find((c) => c.properties.writeWithoutResponse || c.properties.write);
      if (escrita) {
        return escrita;
      }
    }
    throw new Error('A impressora não aceitou a conexão de impressão');
  }
}
