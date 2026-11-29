import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { EMPTY, of } from 'rxjs';
import { PedidosProntosService } from '../../core/notificacoes/pedidos-prontos.service';
import { ComandaService } from './comanda/comanda.service';
import { GarcomLayoutComponent } from './garcom-layout.component';
import { garcomRoutes } from './garcom.routes';
import { MesasService } from './mesas/mesas.service';

describe('rotas do garcom', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'garcom', children: garcomRoutes }]),
        { provide: PedidosProntosService, useValue: { escutar: () => EMPTY } },
        { provide: MesasService, useValue: { listar: () => of([]) } },
        { provide: ComandaService, useValue: { buscarAbertaDaMesa: () => EMPTY, buscarPorId: () => EMPTY } },
      ],
    });
  });

  it('resolve /garcom no mapa de mesas', async () => {
    const harness = await RouterTestingHarness.create();
    const componente = await harness.navigateByUrl('/garcom');
    expect(componente).toBeInstanceOf(GarcomLayoutComponent);
    expect(harness.routeNativeElement?.querySelector('app-mapa-mesas')).not.toBeNull();
  });

  it('resolve /garcom/mesas/:id/comanda na tela de comanda', async () => {
    const harness = await RouterTestingHarness.create();
    const componente = await harness.navigateByUrl('/garcom/mesas/abc/comanda');

    expect(TestBed.inject(Location).path()).toBe('/garcom/mesas/abc/comanda');
    expect(componente).toBeInstanceOf(GarcomLayoutComponent);
    expect(harness.routeNativeElement?.querySelector('app-gerenciamento-comanda')).not.toBeNull();
  });
});
