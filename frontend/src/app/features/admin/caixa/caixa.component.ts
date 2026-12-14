import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideDownload } from '@ng-icons/lucide';
import { CabecalhoPaginaComponent } from '../../../shared/admin-ui/cabecalho-pagina.component';
import { CampoValorComponent } from '../../../shared/admin-ui/campo-valor.component';
import { KpiCardComponent } from '../../../shared/admin-ui/kpi-card.component';
import { ModalComponent } from '../../../shared/admin-ui/modal.component';
import { SelectComponent } from '../../../shared/admin-ui/select.component';
import { TabelaAdminComponent } from '../../../shared/admin-ui/tabela-admin.component';
import { SnackbarService } from '../../../shared/snackbar/snackbar.service';
import { CaixaService, FormaPagamento, ResumoCaixa } from './caixa.service';
import { gerarPdf } from './gerar-pdf';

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
  imports: [CabecalhoPaginaComponent, KpiCardComponent, ModalComponent, CampoValorComponent, SelectComponent, TabelaAdminComponent, NgIcon],
  viewProviders: [provideIcons({ lucideDownload })],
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
      : 'Nenhum caixa aberto';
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

  protected readonly modalAberto = signal(false);
  protected readonly valorTexto = signal('');
  protected readonly motivo = signal('');
  protected readonly saidaValida = computed(() => lerValorReais(this.valorTexto()) > 0 && this.motivo().trim().length > 0);

  protected readonly saidasAbertas = signal(false);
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

  protected abrirModal(): void {
    this.valorTexto.set('');
    this.motivo.set('');
    this.modalAberto.set(true);
  }

  protected fecharModal(): void {
    this.modalAberto.set(false);
  }

  protected confirmarSaida(evento: Event): void {
    evento.preventDefault();
    if (!this.saidaValida()) {
      return;
    }
    this.caixaService.registrarSaida(lerValorReais(this.valorTexto()), this.motivo().trim()).subscribe({
      next: (caixa) => {
        this.resumo.set(caixa);
        this.fecharModal();
      },
      error: () => this.falhar(),
    });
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

  protected confirmarExportar(): void {
    this.exportarAberto.set(false);

    if (this.visao() === 'historico') {
      const linhas = [
        'Histórico de caixa',
        `Período: ${this.rotuloPeriodo()}`,
        '',
        'Data     Abertura  Fechamento  Entradas        Saídas         Saldo final     Responsável',
        ...this.caixasNoPeriodo().map(
          (c) =>
            `${formatarDia(c.abertoEm).padEnd(9)}${formatarHora(c.abertoEm).padEnd(10)}${formatarHora(c.fechadoEm).padEnd(12)}${formatarReais(c.totalEntradas).padEnd(16)}${formatarReais(c.totalSaidas).padEnd(15)}${formatarReais(c.valorContado ?? c.esperadoEmCaixa).padEnd(16)}${c.responsavel}`,
        ),
      ];
      this.baixarPdf('historico-caixas.pdf', linhas);
      return;
    }

    const caixa = this.resumo();
    if (!caixa) {
      return;
    }
    const saidas = caixa.saidas.map((s) => `- ${s.motivo}: ${formatarReais(s.valor)}`);
    const linhas = [
      'Caixa da semana',
      `Data: ${formatarDia(caixa.abertoEm)}`,
      '',
      `Entradas: ${formatarReais(caixa.totalEntradas)}`,
      `Saídas: ${formatarReais(caixa.totalSaidas)}`,
      `Esperado em caixa: ${formatarReais(caixa.esperadoEmCaixa)}`,
      '',
      'Saídas registradas:',
      ...(saidas.length ? saidas : ['(nenhuma saída registrada)']),
    ];
    this.baixarPdf('caixa-da-semana.pdf', linhas);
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

  private baixarPdf(nome: string, linhas: string[]): void {
    const bytes = gerarPdf(linhas);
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
