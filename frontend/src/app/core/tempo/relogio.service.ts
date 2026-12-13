import { Injectable, signal } from '@angular/core';

const INTERVALO_MS = 30000;

@Injectable({ providedIn: 'root' })
export class RelogioService {
  private readonly instante = signal(Date.now());
  readonly agora = this.instante.asReadonly();

  constructor() {
    setInterval(() => this.instante.set(Date.now()), INTERVALO_MS);
  }
}
