import { TestBed } from '@angular/core/testing';
import { SnackbarComponent } from './snackbar.component';
import { SnackbarService } from './snackbar.service';

describe('SnackbarComponent', () => {
  it('exibe a mensagem e some ao fechar', () => {
    const fixture = TestBed.createComponent(SnackbarComponent);
    const html = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    expect(html.querySelector('[role="status"]')).toBeNull();

    TestBed.inject(SnackbarService).mostrar('Pedido da mesa 3 está pronto');
    fixture.detectChanges();
    expect(html.querySelector('[role="status"]')?.textContent).toContain('Pedido da mesa 3 está pronto');

    (html.querySelector('button') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(html.querySelector('[role="status"]')).toBeNull();
  });
});
