import { ApplicationRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AuthService } from '../../../core/auth/auth.service';
import { SnackbarService } from '../../../shared/snackbar/snackbar.service';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { MesasService } from '../mesas/mesas.service';
import { ComandaDetalhes } from './comanda';
import { ComandaService } from './comanda.service';
import { PedidoService } from './pedido.service';
import { Produto } from './produto';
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
  const cardapio: Produto[] = [
    { id: 'p1', nome: 'Calabresa', descricao: 'Com cebola', preco: null, precoMedia: 40, precoGrande: 55, categoria: 'Pizza salgada' },
    { id: 'p2', nome: 'Refrigerante', descricao: null, preco: 10, precoMedia: null, precoGrande: null, categoria: 'Bebidas' },
    { id: 'p3', nome: 'Suco de uva', descricao: null, preco: 12, precoMedia: null, precoGrande: null, categoria: 'Bebidas' },
  ];

  let fixture: ComponentFixture<GerenciamentoComandaComponent>;

  function montar(): HTMLElement {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: 'm1' })), snapshot: { paramMap: convertToParamMap({ id: 'm1' }) } },
        },
        { provide: AuthService, useValue: { perfilAtual: () => 'GARCOM', nomeAtual: () => 'Teste', sair: () => undefined } },
        { provide: MesasService, useValue: { listar: () => of([{ id: 'm1', numero: 1, status: 'OCUPADA' }]) } },
        { provide: ComandaService, useValue: { buscarAbertaDaMesa, buscarPorId, fechar } },
        { provide: ProdutoService, useValue: { listarDisponiveis } },
        { provide: PedidoService, useValue: { criar: criarPedido } },
      ],
    });
    vi.spyOn(TestBed.inject(Router), 'navigate').mockImplementation(navigate);
    fixture = TestBed.createComponent(GerenciamentoComandaComponent);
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

  function botao(html: HTMLElement, texto: string): HTMLButtonElement {
    const encontrado = Array.from(html.querySelectorAll('button')).find((b) => b.textContent?.includes(texto));
    if (!encontrado) {
      throw new Error(`Botao "${texto}" nao encontrado`);
    }
    return encontrado;
  }

  /** Abre o cardápio e troca para o tipo informado (o padrão é Pizza, que usa o montador). */
  function abrirCardapio(html: HTMLElement, tipo = 'Bebidas'): void {
    botao(html, 'Adicionar pedido').click();
    fixture.componentInstance['escolherTipo'](tipo);
    fixture.detectChanges();
    atualizar();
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
    expect(html.querySelector('.item-nome')?.textContent).toContain('Pizza Calabresa');
    expect(html.querySelector('.quantidade-badge')?.textContent).toContain('2x');
    expect(html.querySelector('.total')?.textContent).toMatch(/90,00/);
  });

  it('avisa quando a comanda nao tem itens', () => {
    buscarPorId.mockReturnValue(of({ ...detalhes, itens: [], valorTotal: 0 }));
    const html = criar();
    expect(html.textContent).toContain('Nenhum pedido lançado nesta mesa ainda');
  });

  it('mostra erro amigavel quando a comanda nao carrega', () => {
    buscarAbertaDaMesa.mockReturnValue(throwError(() => new Error('falha')));
    const html = montar();
    expect(html.querySelector('[role="alert"]')?.textContent).toContain(MENSAGEM_ERRO_CARREGAR_COMANDA);
  });

  it('abre o resumo com observacao ao clicar em fechar e permite cancelar', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    const html = criar();

    botao(html, 'Fechar comanda').click();
    atualizar();
    expect(html.querySelector('.resumo')).not.toBeNull();
    expect(html.querySelector('textarea')).not.toBeNull();

    botao(html, 'Cancelar').click();
    atualizar();
    expect(html.querySelector('.resumo')).toBeNull();
  });

  it('fecha a comanda com a observacao e volta para o mapa', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    fechar.mockReturnValue(of({}));
    const html = criar();

    botao(html, 'Fechar comanda').click();
    atualizar();
    const campo = html.querySelector('textarea') as HTMLTextAreaElement;
    campo.value = '  cliente satisfeito ';
    campo.dispatchEvent(new Event('input'));
    botao(html, 'Pix').click();
    atualizar();
    botao(html, 'Confirmar').click();

    expect(fechar).toHaveBeenCalledWith('c1', 'cliente satisfeito', 'PIX');
    expect(navigate).toHaveBeenCalledWith(['/garcom']);
  });

  it('mostra erro e permanece na tela quando o fechamento falha', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    fechar.mockReturnValue(throwError(() => new Error('falha')));
    const html = criar();
    const mostrar = vi.spyOn(TestBed.inject(SnackbarService), 'mostrar');

    botao(html, 'Fechar comanda').click();
    atualizar();
    botao(html, 'Dinheiro').click();
    atualizar();
    botao(html, 'Confirmar').click();
    atualizar();

    expect(navigate).not.toHaveBeenCalled();
    expect(mostrar).toHaveBeenCalledWith(MENSAGEM_ERRO_FECHAR_COMANDA);
    expect(html.querySelector('.resumo')).not.toBeNull();
  });

  it('so libera o fechamento depois de escolher a forma de pagamento', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    const html = criar();

    botao(html, 'Fechar comanda').click();
    atualizar();
    expect(botao(html, 'Confirmar').disabled).toBe(true);

    botao(html, 'Cartão').click();
    atualizar();
    expect(botao(html, 'Confirmar').disabled).toBe(false);
  });

  it('lista o cardapio da categoria escolhida com nome e preco', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    const html = criar();
    abrirCardapio(html);

    expect(html.querySelectorAll('.produto').length).toBe(2);
    expect(html.querySelector('.produto')?.textContent).toContain('Refrigerante');
    expect(html.querySelector('.produto')?.textContent).toMatch(/10,00/);
  });

  it('mostra erro quando o cardapio nao carrega', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    listarDisponiveis.mockReturnValue(throwError(() => new Error('falha')));
    const html = criar();
    abrirCardapio(html);
    expect(html.textContent).toContain(MENSAGEM_ERRO_CARREGAR_CARDAPIO);
  });

  it('mantem o envio desabilitado sem itens escolhidos', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    const html = criar();
    abrirCardapio(html);
    expect(botao(html, 'Enviar pedido').disabled).toBe(true);
  });

  it('envia o pedido com os itens escolhidos e atualiza a comanda', () => {
    const atualizada = { ...detalhes, valorTotal: 110 };
    buscarPorId.mockReturnValueOnce(of(detalhes)).mockReturnValueOnce(of(atualizada));
    criarPedido.mockReturnValue(of({}));
    const html = criar();
    abrirCardapio(html);

    const mais = html.querySelector('[aria-label^="Adicionar Refrigerante"]') as HTMLButtonElement;
    mais.click();
    mais.click();
    atualizar();
    expect(html.querySelector('.produto .quantidade-valor')?.textContent).toBe('2');
    expect(botao(html, 'Enviar pedido').textContent).toMatch(/20,00/);

    botao(html, 'Enviar pedido').click();
    atualizar();

    expect(criarPedido).toHaveBeenCalledWith('c1', [
      { produtoId: 'p2', quantidade: 2, tamanho: null, sabores: null, observacao: null, bordaId: null },
    ]);
    expect(html.querySelector('.total')?.textContent).toMatch(/110,00/);
    expect(html.querySelector('.produto .quantidade-valor')?.textContent).toBe('0');
  });

  it('remove uma unidade escolhida sem ficar negativo', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    const html = criar();
    abrirCardapio(html);
    (html.querySelector('[aria-label^="Adicionar Refrigerante"]') as HTMLButtonElement).click();
    atualizar();
    (html.querySelector('[aria-label^="Remover Refrigerante"]') as HTMLButtonElement).click();
    atualizar();
    expect(html.querySelector('.produto .quantidade-valor')?.textContent).toBe('0');
  });

  it('mostra erro e preserva a selecao quando o envio do pedido falha', () => {
    buscarPorId.mockReturnValue(of(detalhes));
    criarPedido.mockReturnValue(throwError(() => new Error('falha')));
    const html = criar();
    abrirCardapio(html);

    (html.querySelector('[aria-label^="Adicionar Refrigerante"]') as HTMLButtonElement).click();
    atualizar();
    botao(html, 'Enviar pedido').click();
    atualizar();

    expect(html.textContent).toContain(MENSAGEM_ERRO_ENVIAR_PEDIDO);
    expect(html.querySelector('.produto .quantidade-valor')?.textContent).toBe('1');
  });
});
