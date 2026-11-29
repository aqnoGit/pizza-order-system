import { TestBed } from '@angular/core/testing';
import { DURACAO_SNACKBAR_MS, SnackbarService } from './snackbar.service';

describe('SnackbarService', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('mostra a mensagem e a remove depois da duracao', () => {
    const service = TestBed.inject(SnackbarService);
    service.mostrar('Pedido pronto');
    expect(service.mensagem()).toBe('Pedido pronto');

    vi.advanceTimersByTime(DURACAO_SNACKBAR_MS);
    expect(service.mensagem()).toBeNull();
  });

  it('troca a mensagem e reinicia o tempo quando chega outra', () => {
    const service = TestBed.inject(SnackbarService);
    service.mostrar('primeira');
    vi.advanceTimersByTime(DURACAO_SNACKBAR_MS - 1);
    service.mostrar('segunda');
    vi.advanceTimersByTime(DURACAO_SNACKBAR_MS - 1);
    expect(service.mensagem()).toBe('segunda');
  });

  it('fecha manualmente', () => {
    const service = TestBed.inject(SnackbarService);
    service.mostrar('x');
    service.fechar();
    expect(service.mensagem()).toBeNull();
  });
});
