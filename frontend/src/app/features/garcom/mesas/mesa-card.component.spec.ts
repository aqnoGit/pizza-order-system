import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Mesa } from './mesa';
import { MesaCardComponent } from './mesa-card.component';

describe('MesaCardComponent', () => {
  let fixture: ComponentFixture<MesaCardComponent>;

  function criar(mesa: Mesa): HTMLElement {
    fixture = TestBed.createComponent(MesaCardComponent);
    fixture.componentRef.setInput('mesa', mesa);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('mostra mesa livre com a classe livre', () => {
    const html = criar({ id: 'a', numero: 3, status: 'LIVRE' });
    const cartao = html.querySelector('.mesa') as HTMLElement;
    expect(cartao.classList.contains('livre')).toBe(true);
    expect(html.textContent).toContain('03');
    expect(html.textContent).not.toContain('R$');
  });

  it('mostra mesa ocupada com a classe ocupada e o valor da comanda', () => {
    const html = criar({ id: 'b', numero: 4, status: 'OCUPADA', valorComanda: 42 });
    const cartao = html.querySelector('.mesa') as HTMLElement;
    expect(cartao.classList.contains('ocupada')).toBe(true);
    expect(html.textContent).toContain('R$');
  });

  it('mostra "Aberta • sem pedidos" na mesa ocupada ainda sem consumo', () => {
    const html = criar({ id: 'd', numero: 6, status: 'OCUPADA', valorComanda: 0 });
    expect(html.textContent).toContain('Aberta • sem pedidos');
    expect(html.textContent).not.toContain('R$');
  });

  it('emite a mesa ao clicar', () => {
    const mesa: Mesa = { id: 'c', numero: 5, status: 'LIVRE' };
    const html = criar(mesa);
    const emitidas: Mesa[] = [];
    fixture.componentInstance.selecionar.subscribe((m) => emitidas.push(m));
    (html.querySelector('.mesa') as HTMLElement).click();
    expect(emitidas).toEqual([mesa]);
  });
});
