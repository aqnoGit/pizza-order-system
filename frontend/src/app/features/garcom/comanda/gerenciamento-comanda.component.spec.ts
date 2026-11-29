import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ComandaDetalhes } from './comanda';
import { ComandaService } from './comanda.service';
import { PedidoService } from './pedido.service';
import { ProdutoService } from './produto.service';
import {
  GerenciamentoComandaComponent,
  MENSAGEM_ERRO_CARREGAR_CARDAPIO,
  MENSAGEM_ERRO_CARREGAR_COMANDA,
  MENSAGEM_ERRO_ENVIAR_PEDIDO,
  MENSAGEM_ERRO_FECHAR_COMANDA,
} from './gerenciamento-comanda.component';

describe('GerenciamentoComandaComponent', () => {
  const detalhes: ComandaDetalhes = {
    id: 'c1',
    mesaId: 'm1',
    garcomId: 'g1',
    status: 'ABERTA',
    abertaEm: '2026-11-12T10:00:00',
    fechadaEm: null,
    valorTotal: 90,
    itens: [
      { nome: 'Pizza Calabresa', quantidade: 2, precoUnitario: 40, subtotal: 80 },
      { nome: 'Refrigerante', quantidade: 1, precoUnitario: 10, subtotal: 10 },
    ],
  };

  const buscarAbertaDaMesa = vi.fn();
  const buscarPorId = vi.fn();
  const fechar = vi.fn();
  const navigate = vi.fn();
  const listarDisponiveis = vi.fn();
  const criarPedido = vi.fn();
  const cardapio = [
    { id: 'p1', nome: 'Pizza Calabresa', descricao: 'Com cebola', preco: 40, categoria: 'PIZZA' },
    { id: 'p2', nome: 'Refrigerante', descricao: null, preco: 10, categoria: 'BEBIDA' },
  ];

  function montar(): HTMLElement {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: 'm1' })) } },
        { provide: ComandaService, useValue: { buscarAbertaDaMesa, buscarPorId, fechar } },
        { provide: ProdutoService, useValue: { listarDisponiveis } },
        { provide: PedidoService, useValue: { criar: criarPedido } },
      ],
    });
    vi.spyOn(TestBed.inject(Router), 'navigate').mockImplementation(navigate);
    const fixture = TestBed.createComponent(GerenciamentoComandaComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function criar(): HTMLElement {
    buscarAbertaDaMesa.mockReturnValue(of({ id: 'c1' }));
    return montar();
  }

  function atualizar(): void {
    TestBed.inject(ApplicationRef).tick();
  }

  beforeEach(() => {
    buscarAbertaDaMesa.mockReset();
    buscarPorId.mockReset();
    fechar.mockReset();
    navigate.mockReset();
    listarDisponiveis.mockReset();
    listarDisponiveis.mockReturnValue(of(cardapio));
    criarPedido.mockReset();
  });

  it('carrega a comanda aberta da mesa e lista itens com subtotal e total', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    const html = criar();

    expect(buscarAbertaDaMesa).toHaveBeenCalledWith('m1');
    expect(buscarPorId).toHaveBeenCalledWith('c1');
    expect(html.querySelectorAll('.item').length).toBe(2);
    expect(html.textContent).toContain('2x Pizza Calabresa');
    expect(html.querySelector('.total')?.textContent).toMatch(/90,00/);
  });

  it('avisa quando a comanda nao tem itens', () => {
    buscarPorId.mockReturnValue(of({ ...detalhes, itens: [], valorTotal: 0 }));
    const html = criar();
    expect(html.textContent).toContain('Nenhum item na comanda');
  });

  it('mostra erro amigavel quando a comanda nao carrega', () => {
    buscarAbertaDaMesa.mockReturnValue(throwError(() => new Error('falha')));
    const html = montar();
    expect(html.querySelector('[role="alert"]')?.textContent).toContain(MENSAGEM_ERRO_CARREGAR_COMANDA);
  });

  it('abre o resumo com observacao ao clicar em fechar e permite cancelar', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    const html = criar();

    (html.querySelector('.fechar-comanda') as HTMLButtonElement).click();
    atualizar();
    expect(html.querySelector('.resumo')).not.toBeNull();
    expect(html.querySelector('textarea')).not.toBeNull();

    (html.querySelector('.botao-secundario') as HTMLButtonElement).click();
    atualizar();
    expect(html.querySelector('.resumo')).toBeNull();
  });

  it('fecha a comanda com a observacao e volta para o mapa', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    fechar.mockReturnValue(of({}));
    const html = criar();

    (html.querySelector('.fechar-comanda') as HTMLButtonElement).click();
    atualizar();
    const campo = html.querySelector('textarea') as HTMLTextAreaElement;
    campo.value = '  cliente satisfeito ';
    campo.dispatchEvent(new Event('input'));
    (html.querySelector('.resumo .botao-primario') as HTMLButtonElement).click();

    expect(fechar).toHaveBeenCalledWith('c1', 'cliente satisfeito');
    expect(navigate).toHaveBeenCalledWith(['/garcom']);
  });

  it('mostra erro e permanece na tela quando o fechamento falha', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    fechar.mockReturnValue(throwError(() => new Error('falha')));
    const html = criar();

    (html.querySelector('.fechar-comanda') as HTMLButtonElement).click();
    atualizar();
    (html.querySelector('.resumo .botao-primario') as HTMLButtonElement).click();
    atualizar();

    expect(navigate).not.toHaveBeenCalled();
    expect(html.querySelector('[role="alert"]')?.textContent).toContain(MENSAGEM_ERRO_FECHAR_COMANDA);
  });

  it('lista o cardapio com nome e preco', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    const html = criar();
    expect(html.querySelectorAll('.produto').length).toBe(2);
    expect(html.querySelector('.produto')?.textContent).toContain('Pizza Calabresa');
    expect(html.querySelector('.produto')?.textContent).toMatch(/40,00/);
  });

  it('mostra erro quando o cardapio nao carrega', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    listarDisponiveis.mockReturnValue(throwError(() => new Error('falha')));
    const html = criar();
    expect(html.textContent).toContain(MENSAGEM_ERRO_CARREGAR_CARDAPIO);
  });

  it('mantem o envio desabilitado sem itens escolhidos', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    const html = criar();
    expect((html.querySelector('.enviar-pedido') as HTMLButtonElement).disabled).toBe(true);
  });

  it('envia o pedido com os itens escolhidos e atualiza a comanda', () => {
    const atualizada = { ...detalhes, valorTotal: 130 };
    buscarPorId.mockReturnValueOnce(of(detalhes)).mockReturnValueOnce(of(atualizada));
    criarPedido.mockReturnValue(of({}));
    const html = criar();

    const mais = html.querySelector('[aria-label="Adicionar Pizza Calabresa"]') as HTMLButtonElement;
    mais.click();
    mais.click();
    atualizar();
    expect(html.querySelector('.produto .quantidade-valor')?.textContent).toBe('2');
    expect(html.querySelector('.enviar-pedido')?.textContent).toMatch(/80,00/);

    (html.querySelector('.enviar-pedido') as HTMLButtonElement).click();
    atualizar();

    expect(criarPedido).toHaveBeenCalledWith('c1', [{ produtoId: 'p1', quantidade: 2 }]);
    expect(html.querySelector('.total')?.textContent).toMatch(/130,00/);
    expect(html.querySelector('.produto .quantidade-valor')?.textContent).toBe('0');
  });

  it('remove uma unidade escolhida sem ficar negativo', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    const html = criar();
    const menos = html.querySelector('[aria-label="Remover Pizza Calabresa"]') as HTMLButtonElement;
    (html.querySelector('[aria-label="Adicionar Pizza Calabresa"]') as HTMLButtonElement).click();
    atualizar();
    menos.click();
    atualizar();
    expect(html.querySelector('.produto .quantidade-valor')?.textContent).toBe('0');
  });

  it('mostra erro e preserva a selecao quando o envio do pedido falha', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    criarPedido.mockReturnValue(throwError(() => new Error('falha')));
    const html = criar();

    (html.querySelector('[aria-label="Adicionar Pizza Calabresa"]') as HTMLButtonElement).click();
    atualizar();
    (html.querySelector('.enviar-pedido') as HTMLButtonElement).click();
    atualizar();

    expect(html.textContent).toContain(MENSAGEM_ERRO_ENVIAR_PEDIDO);
    expect(html.querySelector('.produto .quantidade-valor')?.textContent).toBe('1');
  });
});
