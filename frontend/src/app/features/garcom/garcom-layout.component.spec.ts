import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { PedidoPronto, PedidosProntosService } from '../../core/notificacoes/pedidos-prontos.service';
import { SnackbarService } from '../../shared/snackbar/snackbar.service';
import { GarcomLayoutComponent } from './garcom-layout.component';

describe('GarcomLayoutComponent', () => {
  it('mostra o snackbar quando um pedido fica pronto', () => {
    const pedidos = new Subject<PedidoPronto>();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: PedidosProntosService, useValue: { escutar: () => pedidos } }],
    });
    const fixture = TestBed.createComponent(GarcomLayoutComponent);
    fixture.detectChanges();

    pedidos.next({ pedidoId: 'p1', numeroMesa: 5, descricao: '1× Pizza M Calabresa' });
    fixture.detectChanges();

    expect(TestBed.inject(SnackbarService).mensagem()).toBe('Pedido da mesa 5 está pronto');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Pedido da mesa 5 está pronto');
  });
});
