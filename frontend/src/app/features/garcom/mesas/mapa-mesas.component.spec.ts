import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { PedidosProntosService } from '../../../core/notificacoes/pedidos-prontos.service';
import { SnackbarService } from '../../../shared/snackbar/snackbar.service';
import { ComandaService } from '../comanda/comanda.service';
import { PedidoService } from '../comanda/pedido.service';
import { Mesa } from './mesa';
import { MapaMesasComponent, MENSAGEM_ERRO_ABRIR_COMANDA, MENSAGEM_ERRO_MESAS } from './mapa-mesas.component';
import { MesasService } from './mesas.service';

describe('MapaMesasComponent', () => {
  const navigate = vi.fn();
  const criarComanda = vi.fn();
  const mostrar = vi.fn();

  function criar(listar: () => unknown): HTMLElement {
    navigate.mockClear();
    criarComanda.mockReset();
    mostrar.mockClear();
    TestBed.configureTestingModule({
      providers: [
        { provide: MesasService, useValue: { listar } },
        { provide: ComandaService, useValue: { criar: criarComanda } },
        { provide: Router, useValue: { url: '/garcom/mesas', navigate } },
        { provide: PedidoService, useValue: { listarProntos: () => of([]), marcarEntregue: () => of({}) } },
        { provide: PedidosProntosService, useValue: { escutar: () => new Subject() } },
        { provide: SnackbarService, useValue: { mostrar } },
        { provide: AuthService, useValue: { perfilAtual: () => 'GARCOM', nomeAtual: () => null, sair: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(MapaMesasComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('mostra um card por mesa com seu status', () => {
    const mesas: Mesa[] = [
      { id: 'a', numero: 1, status: 'LIVRE' },
      { id: 'b', numero: 2, status: 'OCUPADA' },
    ];
    const html = criar(() => of(mesas));

    expect(html.querySelectorAll('app-mesa-card').length).toBe(2);
    expect(html.querySelectorAll('.mesa.livre').length).toBe(1);
    expect(html.querySelectorAll('.mesa.ocupada').length).toBe(1);
  });

  it('mostra aviso de carregamento enquanto a API nao responde', () => {
    const html = criar(() => new Subject<Mesa[]>());
    expect(html.textContent).toContain('Carregando mesas');
  });

  it('mostra mensagem amigavel quando a API falha', () => {
    const html = criar(() => throwError(() => new Error('falha')));
    expect(html.querySelector('.aviso')?.textContent).toContain('Não foi possível carregar as mesas');
    expect(mostrar).toHaveBeenCalledWith(MENSAGEM_ERRO_MESAS);
  });

  it('mostra aviso quando nao ha mesas', () => {
    const html = criar(() => of([]));
    expect(html.textContent).toContain('Nenhuma mesa cadastrada');
  });

  it('abre a comanda existente ao clicar em mesa ocupada sem criar outra', () => {
    const html = criar(() => of([{ id: 'a', numero: 1, status: 'OCUPADA' } as Mesa]));
    (html.querySelector('.mesa') as HTMLElement).click();
    expect(criarComanda).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/garcom', 'mesas', 'a', 'comanda']);
  });

  function confirmar(html: HTMLElement): void {
    TestBed.inject(ApplicationRef).tick();
    (html.querySelector('.botoes-popup .botao-ok') as HTMLElement).click();
  }

  it('pede confirmacao antes de abrir comanda em mesa livre e nao cria ao cancelar', () => {
    const html = criar(() => of([{ id: 'a', numero: 1, status: 'LIVRE' } as Mesa]));
    (html.querySelector('.mesa') as HTMLElement).click();
    TestBed.inject(ApplicationRef).tick();
    expect(html.querySelector('.popup-mesa')?.textContent).toContain('Mesa 01');
    (html.querySelector('.botao-cancelar') as HTMLElement).click();
    TestBed.inject(ApplicationRef).tick();
    expect(criarComanda).not.toHaveBeenCalled();
    expect(html.querySelector('.popup-mesa')).toBeNull();
  });

  it('cria a comanda e navega ao confirmar em mesa livre', () => {
    const html = criar(() => of([{ id: 'a', numero: 1, status: 'LIVRE' } as Mesa]));
    criarComanda.mockReturnValue(of({ id: 'c1' }));
    (html.querySelector('.mesa') as HTMLElement).click();
    confirmar(html);
    expect(criarComanda).toHaveBeenCalledWith('a');
    expect(navigate).toHaveBeenCalledWith(['/garcom', 'mesas', 'a', 'comanda']);
  });

  it('mostra erro e nao navega quando a criacao da comanda falha', () => {
    const html = criar(() => of([{ id: 'a', numero: 1, status: 'LIVRE' } as Mesa]));
    criarComanda.mockReturnValue(throwError(() => new Error('falha')));
    (html.querySelector('.mesa') as HTMLElement).click();
    confirmar(html);
    TestBed.inject(ApplicationRef).tick();
    expect(navigate).not.toHaveBeenCalled();
    expect(mostrar).toHaveBeenCalledWith(MENSAGEM_ERRO_ABRIR_COMANDA);
  });
});
