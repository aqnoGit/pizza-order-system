import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { PedidoPronto, PedidosProntosService } from '../../core/notificacoes/pedidos-prontos.service';
import { GarcomLayoutComponent } from './garcom-layout.component';

describe('GarcomLayoutComponent', () => {
  it('mostra o popup de pedido pronto quando um pedido fica pronto', () => {
    const pedidos = new Subject<PedidoPronto>();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: PedidosProntosService, useValue: { escutar: () => pedidos } }],
    });
    const fixture = TestBed.createComponent(GarcomLayoutComponent);
    fixture.detectChanges();

    pedidos.next({ pedidoId: 'p1', numeroMesa: 5, descricao: '1× Pizza M Calabresa' });
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Pedido pronto');
    expect(texto).toContain('Mesa 05');
  });
});
