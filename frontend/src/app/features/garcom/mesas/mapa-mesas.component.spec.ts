import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { ComandaService } from '../comanda/comanda.service';
import { Mesa } from './mesa';
import { MapaMesasComponent, MENSAGEM_ERRO_ABRIR_COMANDA, MENSAGEM_ERRO_MESAS } from './mapa-mesas.component';
import { MesasService } from './mesas.service';

describe('MapaMesasComponent', () => {
  const navigate = vi.fn();
  const criarComanda = vi.fn();

  function criar(listar: () => unknown): HTMLElement {
    navigate.mockClear();
    criarComanda.mockReset();
    TestBed.configureTestingModule({
      providers: [
        { provide: MesasService, useValue: { listar } },
        { provide: ComandaService, useValue: { criar: criarComanda } },
        { provide: Router, useValue: { navigate } },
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
    expect(html.querySelector('[role="alert"]')?.textContent).toContain(MENSAGEM_ERRO_MESAS);
  });

  it('mostra aviso quando nao ha mesas', () => {
    const html = criar(() => of([]));
    expect(html.textContent).toContain('Nenhuma mesa cadastrada');
  });

  it('abre a comanda existente ao clicar em mesa ocupada sem criar outra', () => {
    const html = criar(() => of([{ id: 'a', numero: 1, status: 'OCUPADA' } as Mesa]));
    (html.querySelector('button.mesa') as HTMLButtonElement).click();
    expect(criarComanda).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/garcom/mesas', 'a', 'comanda']);
  });

  it('cria a comanda e navega ao clicar em mesa livre', () => {
    const html = criar(() => of([{ id: 'a', numero: 1, status: 'LIVRE' } as Mesa]));
    criarComanda.mockReturnValue(of({ id: 'c1' }));
    (html.querySelector('button.mesa') as HTMLButtonElement).click();
    expect(criarComanda).toHaveBeenCalledWith('a');
    expect(navigate).toHaveBeenCalledWith(['/garcom/mesas', 'a', 'comanda']);
  });

  it('mostra erro e nao navega quando a criacao da comanda falha', () => {
    const html = criar(() => of([{ id: 'a', numero: 1, status: 'LIVRE' } as Mesa]));
    criarComanda.mockReturnValue(throwError(() => new Error('falha')));
    (html.querySelector('button.mesa') as HTMLButtonElement).click();
    TestBed.inject(ApplicationRef).tick();
    expect(navigate).not.toHaveBeenCalled();
    expect(html.querySelector('[role="alert"]')?.textContent).toContain(MENSAGEM_ERRO_ABRIR_COMANDA);
  });
});
