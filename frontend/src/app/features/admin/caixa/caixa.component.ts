import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideDownload, lucidePlus } from '@ng-icons/lucide';
import { ChaveDeslizanteComponent } from '../../../shared/escolha/chave-deslizante.component';
import { CabecalhoPaginaComponent } from '../../../shared/admin-ui/cabecalho-pagina.component';
import { CampoValorComponent } from '../../../shared/admin-ui/campo-valor.component';
import { KpiCardComponent } from '../../../shared/admin-ui/kpi-card.component';
import { ModalComponent } from '../../../shared/admin-ui/modal.component';
import { SelectComponent } from '../../../shared/admin-ui/select.component';
import { TabelaAdminComponent } from '../../../shared/admin-ui/tabela-admin.component';
import { SnackbarService } from '../../../shared/snackbar/snackbar.service';
import { CaixaService, FormaPagamento, ResumoCaixa } from './caixa.service';
import { carregarLogoExtrato, gerarExtratoCaixa } from './extrato-caixa';

type Visao = 'dia' | 'historico';

type PeriodoExport = 'hoje' | '7dias' | '30dias' | 'todos' | 'personalizado';

interface PagamentoResumo {
  forma: FormaPagamento;
  nome: string;
  cor: string;
  valor: number;
  percentual: number;
}

const OPCOES_EXPORT: { valor: PeriodoExport; rotulo: string }[] = [
  { valor: 'hoje', rotulo: 'Hoje' },
  { valor: '7dias', rotulo: 'Últimos 7 dias' },
  { valor: '30dias', rotulo: 'Últimos 30 dias' },
  { valor: 'todos', rotulo: 'Todo o histórico' },
  { valor: 'personalizado', rotulo: 'Personalizado' },
];

const FORMAS_PAGAMENTO: { forma: FormaPagamento; nome: string; cor: string }[] = [
  { forma: 'PIX', nome: 'Pix', cor: 'var(--vinho, #5c1616)' },
  { forma: 'CARTAO', nome: 'Cartão', cor: '#a13337' },
  { forma: 'DINHEIRO', nome: 'Dinheiro', cor: '#c4696d' },
  { forma: 'EM_ABERTO', nome: 'Em aberto', cor: '#bdbdbd' },
];

const OPCOES_FORMA_ENTRADA: { valor: FormaPagamento; rotulo: string }[] = [
  { valor: 'DINHEIRO', rotulo: 'Dinheiro' },
  { valor: 'PIX', rotulo: 'Pix' },
  { valor: 'CARTAO', rotulo: 'Cartão' },
];

const MENSAGEM_FALHA = 'Não foi possível concluir a operação.';

function formatarReais(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function lerValorReais(texto: string): number {
  const numero = parseFloat(texto.replace(/\./g, '').replace(',', '.'));
  return Number.isNaN(numero) ? 0 : numero;
}

function isoDeData(data: Date): string {
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-${dia}`;
}

function formatarDia(iso: string): string {
  const data = new Date(iso);
  return `${String(data.getDate()).padStart(2, '0')}/${String(data.getMonth() + 1).padStart(2, '0')}`;
}

function formatarHora(iso: string | null): string {
  return iso ? new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
}

@Component({
  selector: 'app-caixa',
  imports: [CabecalhoPaginaComponent, ChaveDeslizanteComponent, KpiCardComponent, ModalComponent, CampoValorComponent, SelectComponent, TabelaAdminComponent, NgIcon],
  viewProviders: [provideIcons({ lucideDownload, lucidePlus })],
  templateUrl: './caixa.component.html',
  styleUrl: './caixa.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CaixaComponent implements OnInit {
  private readonly caixaService = inject(CaixaService);
  private readonly snackbar = inject(SnackbarService);
  private readonly router = inject(Router);

  protected readonly visao = signal<Visao>(
    inject(ActivatedRoute).snapshot.data['visao'] === 'historico' ? 'historico' : 'dia',
  );
  protected readonly formatar = formatarReais;
  protected readonly formatarHora = formatarHora;
  protected readonly formatarDia = formatarDia;

  protected readonly resumo = signal<ResumoCaixa | null>(null);
  protected readonly historico = signal<ResumoCaixa[]>([]);
  protected readonly carregado = signal(false);

  protected readonly colunasHistorico = ['Data', 'Abertura', 'Fechamento', 'Entradas', 'Saídas', 'Saldo final', 'Responsável'];
  protected readonly largurasHistorico = ['12%', '14%', '14%', '14%', '14%', '14%', '18%'];

  /** Valor de comandas fechadas sem pagamento: aparece na conferência, mas não entra no saldo. */
  protected emAberto(caixa: ResumoCaixa): number {
    return caixa.entradasPorForma.find((entrada) => entrada.formaPagamento === 'EM_ABERTO')?.valor ?? 0;
  }

  /** Saldo do período: fundo + entradas recebidas − saídas (o em aberto não entra). */
  protected saldo(caixa: ResumoCaixa): number {
    return Math.round((caixa.fundoAbertura + caixa.totalEntradas - caixa.totalSaidas) * 100) / 100;
  }

  protected readonly tituloPagina = computed(() => (this.visao() === 'historico' ? 'Histórico de caixa' : 'Caixa da semana'));
  protected readonly subtituloPagina = computed(() => {
    if (this.visao() === 'historico') {
      return '';
    }
    const caixa = this.resumo();
    return caixa
      ? `${formatarDia(caixa.abertoEm)} · aberto às ${formatarHora(caixa.abertoEm)} por ${caixa.responsavel}`
      : '';
  });

  protected readonly pagamentos = computed<PagamentoResumo[]>(() => {
    const caixa = this.resumo();
    const total = caixa?.totalEntradas ?? 0;
    return FORMAS_PAGAMENTO.map(({ forma, nome, cor }) => {
      const valor = caixa?.entradasPorForma.find((entrada) => entrada.formaPagamento === forma)?.valor ?? 0;
      return { forma, nome, cor, valor, percentual: total ? Math.round((valor / total) * 1000) / 10 : 0 };
    });
  });

  protected readonly dinheiroRecebido = computed(
    () => this.pagamentos().find((pagamento) => pagamento.forma === 'DINHEIRO')?.valor ?? 0,
  );

  protected readonly valorContado = signal('');
  protected readonly observacao = signal('');
  protected readonly diferenca = computed(() => {
    const esperado = this.resumo()?.esperadoEmCaixa ?? 0;
    return Math.round((lerValorReais(this.valorContado()) - esperado) * 100) / 100;
  });
  protected readonly valorAbsoluto = computed(() => formatarReais(Math.abs(this.diferenca())));

  protected readonly fundoTexto = signal('');
  protected readonly fundoValido = computed(() => lerValorReais(this.fundoTexto()) >= 0 && this.fundoTexto() !== '');


  protected readonly saidasAbertas = signal(false);

  protected readonly lancamentoAberto = signal(false);
  protected readonly entradasAbertas = signal(false);
  protected readonly tiposLancamento = ['Entrada', 'Saída'] as const;
  protected readonly ehEntrada = signal(true);
  protected readonly opcoesFormaEntrada = OPCOES_FORMA_ENTRADA;
  protected readonly valorLancamento = signal('');
  protected readonly formaEntrada = signal<FormaPagamento>('DINHEIRO');
  protected readonly descricaoLancamento = signal('');
  protected readonly lancamentoValido = computed(
    () => lerValorReais(this.valorLancamento()) > 0 && this.descricaoLancamento().trim().length > 0,
  );
  protected readonly confirmacaoAberta = signal(false);

  protected readonly exportarAberto = signal(false);
  protected readonly opcoesExport = OPCOES_EXPORT;
  protected readonly periodoExport = signal<PeriodoExport>('7dias');
  protected readonly deExport = signal('');
  protected readonly ateExport = signal('');

  ngOnInit(): void {
    if (this.visao() === 'historico') {
      this.caixaService.historico().subscribe({
        next: (lista) => this.historico.set(lista),
        error: () => this.falhar(),
      });
      return;
    }
    this.caixaService.atual().subscribe({
      next: (caixa) => {
        this.resumo.set(caixa);
        this.carregado.set(true);
      },
      error: () => this.falhar(),
    });
  }

  protected abrirCaixa(): void {
    this.caixaService.abrir(lerValorReais(this.fundoTexto())).subscribe({
      next: (caixa) => {
        this.resumo.set(caixa);
        this.fundoTexto.set('');
      },
      error: () => this.falhar(),
    });
  }

  protected abrirLancamento(): void {
    this.ehEntrada.set(true);
    this.valorLancamento.set('');
    this.formaEntrada.set('DINHEIRO');
    this.descricaoLancamento.set('');
    this.lancamentoAberto.set(true);
  }

  protected fecharLancamento(): void {
    this.lancamentoAberto.set(false);
  }

  protected escolherFormaEntrada(valor: string): void {
    this.formaEntrada.set(valor as FormaPagamento);
  }

  protected confirmarLancamento(evento: Event): void {
    evento.preventDefault();
    if (!this.lancamentoValido()) {
      return;
    }
    const valor = lerValorReais(this.valorLancamento());
    const descricao = this.descricaoLancamento().trim();
    const envio = this.ehEntrada()
      ? this.caixaService.registrarEntrada(valor, this.formaEntrada(), descricao)
      : this.caixaService.registrarSaida(valor, descricao);
    envio.subscribe({
      next: (caixa) => {
        this.resumo.set(caixa);
        this.fecharLancamento();
      },
      error: () => this.falhar(),
    });
  }

  protected nomeDaForma(forma: FormaPagamento | null): string {
    return FORMAS_PAGAMENTO.find((item) => item.forma === forma)?.nome ?? 'Sem forma de pagamento';
  }

  protected abrirEntradas(): void {
    this.entradasAbertas.set(true);
  }

  protected fecharEntradas(): void {
    this.entradasAbertas.set(false);
  }

  protected abrirSaidas(): void {
    this.saidasAbertas.set(true);
  }

  protected fecharSaidas(): void {
    this.saidasAbertas.set(false);
  }

  protected abrirConfirmacao(): void {
    this.confirmacaoAberta.set(true);
  }

  protected fecharConfirmacao(): void {
    this.confirmacaoAberta.set(false);
  }

  protected confirmarFechamento(): void {
    this.caixaService.fechar(lerValorReais(this.valorContado()), this.observacao() || null).subscribe({
      next: () => {
        this.confirmacaoAberta.set(false);
        this.snackbar.mostrar('Caixa fechado.');
        this.router.navigateByUrl('/admin/visao-geral');
      },
      error: () => this.falhar(),
    });
  }

  protected abrirExportar(): void {
    this.exportarAberto.set(true);
  }

  protected fecharExportar(): void {
    this.exportarAberto.set(false);
  }

  protected escolherPeriodoExport(valor: string): void {
    this.periodoExport.set(valor as PeriodoExport);
  }

  protected async confirmarExportar(): Promise<void> {
    this.exportarAberto.set(false);

    if (this.visao() === 'historico') {
      const caixas = this.caixasNoPeriodo();
      const periodo = this.rotuloPeriodo();
      this.baixarPdf('extrato-caixa.pdf', gerarExtratoCaixa(caixas, periodo, await carregarLogoExtrato()));
      return;
    }

    const caixa = this.resumo();
    if (!caixa) {
      return;
    }
    this.baixarPdf('caixa-da-semana.pdf', gerarExtratoCaixa([caixa], `Caixa de ${formatarDia(caixa.abertoEm)}`, await carregarLogoExtrato()));
  }

  private caixasNoPeriodo(): ResumoCaixa[] {
    const hoje = new Date();
    const dataAtras = (dias: number): string => {
      const data = new Date(hoje);
      data.setDate(data.getDate() - dias);
      return isoDeData(data);
    };
    const hojeIso = isoDeData(hoje);
    const periodo = this.periodoExport();

    return this.historico().filter((caixa) => {
      const data = caixa.abertoEm.slice(0, 10);
      switch (periodo) {
        case 'hoje':
          return data === hojeIso;
        case '7dias':
          return data >= dataAtras(6) && data <= hojeIso;
        case '30dias':
          return data >= dataAtras(29) && data <= hojeIso;
        case 'personalizado':
          return (!this.deExport() || data >= this.deExport()) && (!this.ateExport() || data <= this.ateExport());
        default:
          return true;
      }
    });
  }

  private rotuloPeriodo(): string {
    if (this.periodoExport() === 'personalizado') {
      return `${this.deExport() || 'início'} a ${this.ateExport() || 'hoje'}`;
    }
    return OPCOES_EXPORT.find((o) => o.valor === this.periodoExport())?.rotulo ?? '';
  }

  private baixarPdf(nome: string, bytes: Uint8Array): void {
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = nome;
    link.click();
    URL.revokeObjectURL(url);
  }

  private falhar(): void {
    this.snackbar.mostrar(MENSAGEM_FALHA);
  }
}
