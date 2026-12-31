import { environment } from '../../../environments/environment';

const base = environment.apiUrl;

export const API = {
  base,
  auth: {
    funcionario: `${base}/auth/funcionario`,
    clienteEntrar: `${base}/auth/cliente`,
    clienteCadastrar: `${base}/auth/cliente/cadastro`,
  },
  produtos: {
    base: `${base}/produtos`,
    produto: (id: string) => `${base}/produtos/${id}`,
    disponibilidade: (id: string) => `${base}/produtos/${id}/disponibilidade`,
  },
  funcionamento: `${base}/funcionamento`,
  pizzaria: `${base}/pizzaria`,
  promocoes: {
    base: `${base}/promocoes`,
    ativas: `${base}/promocoes/ativas`,
    promocao: (id: string) => `${base}/promocoes/${id}`,
    ativa: (id: string) => `${base}/promocoes/${id}/ativa`,
  },
  mesas: {
    base: `${base}/mesas`,
    mesa: (id: string) => `${base}/mesas/${id}`,
    ativa: (id: string) => `${base}/mesas/${id}/ativa`,
  },
  comandas: {
    base: `${base}/comandas`,
    aberta: `${base}/comandas/aberta`,
    comanda: (id: string) => `${base}/comandas/${id}`,
    fechar: (id: string) => `${base}/comandas/${id}/fechar`,
    pedidos: (id: string) => `${base}/comandas/${id}/pedidos`,
  },
  pedidos: {
    base: `${base}/pedidos`,
    fila: `${base}/pedidos/fila`,
    prontos: `${base}/pedidos/prontos`,
    historico: `${base}/pedidos/historico`,
    status: (id: string) => `${base}/pedidos/${id}/status`,
    entregue: (id: string) => `${base}/pedidos/${id}/entregue`,
  },
  caixa: {
    base: `${base}/caixa`,
    atual: `${base}/caixa/atual`,
    abertura: `${base}/caixa/abertura`,
    entradas: `${base}/caixa/entradas`,
    saidas: `${base}/caixa/saidas`,
    fechamento: `${base}/caixa/fechamento`,
    historico: `${base}/caixa/historico`,
  },
  equipe: {
    base: `${base}/equipe`,
    integrante: (id: string) => `${base}/equipe/${id}`,
    ativo: (id: string) => `${base}/equipe/${id}/ativo`,
  },
  entrega: {
    pedidos: `${base}/entrega/pedidos`,
    pontos: `${base}/entrega/pontos`,
    pedido: (id: string) => `${base}/entrega/pedidos/${id}`,
    cancelarPedido: (id: string) => `${base}/entrega/pedidos/${id}/cancelamento`,
    pedidoEntregue: (id: string) => `${base}/entrega/pedidos/${id}/entregue`,
    paraSair: `${base}/entregas`,
    tempos: `${base}/tempos-delivery`,
    pagamentos: `${base}/entregas/pagamentos`,
    confirmarPagamento: (id: string) => `${base}/entregas/${id}/pagamento`,
    cancelar: (id: string) => `${base}/entregas/${id}/cancelamento`,
    confirmacaoEnviada: (id: string) => `${base}/entregas/${id}/confirmacao-enviada`,
  },
  vitrine: {
    fotos: `${base}/vitrine/fotos`,
    foto: (id: string) => `${base}/vitrine/fotos/${id}`,
    ordem: `${base}/vitrine/fotos/ordem`,
    logo: (id: string) => `${base}/vitrine/fotos/${id}/logo`,
  },
  push: {
    chavePublica: `${base}/push/chave-publica`,
    inscricoes: `${base}/push/inscricoes`,
  },
};

export const TOPICOS = {
  garcomPedidosProntos: '/topic/garcom/pedidos-prontos',
  filaPedidos: '/topic/pedidos/fila',
  /** Um pedido mudou de status (em qualquer tela): a cozinha se atualiza. */
  statusFila: '/topic/pedidos/fila/status',
  entregaPedido: (id: string) => `/topic/entrega/pedidos/${id}`,
};

export const ROTAS = {
  login: '/login',
  garcom: '/garcom',
  cozinha: '/cozinha',
  delivery: '/delivery',
  admin: '/admin',
  // App do cliente: na raiz do pedepizza.app (ver core/config/enderecos.ts).
  entrega: {
    inicio: '/',
    entrar: '/entrar',
    finalizar: '/finalizar',
    pedidos: '/pedidos',
    promocoes: '/promocoes',
    pontos: '/pontos',
    pedido: (id: string) => `/pedido/${id}`,
    pizza: (tipo: string) => `/pizza/${tipo}`,
    calzone: (tipo: string) => `/calzone/${tipo}`,
  },
};
