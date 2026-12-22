import { ChecklistAbertura, ComissaoMovimento, ContratoLocacaoCompleto, Corretor } from '../types';
import { obterTiposGarantiaAtivos } from './garantias';

export interface ComissaoCorretorCalculada {
  nome: string;
  valor: number | null;
  regraLabel: string;
  pago: boolean;
}

/**
 * Calcula a base de "Pagamento de Locação" sobre o Aluguel Base + Percentual da 1ª Locação.
 * Ex: Base R$ 900,00 com 20% de 1ª locação => comissão calculada sobre R$ 180,00.
 * Se o percentual de 1ª locação não for informado (0), utiliza a própria base do aluguel.
 */
export function calcularBasePagamentoLocacao(valores: ContratoLocacaoCompleto['valores']): {
  baseComissao: number;
  pagamentoLocacaoGerado: number;
  usaPercentualPrimeiraLocacao: boolean;
  pctPrimeiraLocacao: number;
} {
  const aluguelBase = Number(valores.aluguel) || 0;
  const pctPrimeiraLocacao = Number(valores.taxaPrimeiraLocacaoPorcentagem) || 0;
  const pagamentoLocacaoGerado = Number(((aluguelBase * pctPrimeiraLocacao) / 100).toFixed(2));
  const usaPercentualPrimeiraLocacao = pctPrimeiraLocacao > 0;

  return {
    baseComissao: usaPercentualPrimeiraLocacao ? pagamentoLocacaoGerado : aluguelBase,
    pagamentoLocacaoGerado,
    usaPercentualPrimeiraLocacao,
    pctPrimeiraLocacao
  };
}

/**
 * Regra de comissão por corretor aplicada estritamente sobre a base (sem condomínio/IPTU/seguros):
 * - Nino: 40% direto sobre a base (sem desconto de 5%).
 * - Cristina: 50% após desconto de 5% (base * 0.95).
 * - Demais corretores: utiliza comissaoPadrao (%) cadastrada após desconto de 5%; senão "A definir".
 */
export function calcularComissaoCorretor(
  nomeCorretor: string,
  baseComissao: number,
  corretoresLista: Corretor[] = []
): { valor: number | null; regraLabel: string } {
  const baseApos5 = baseComissao * 0.95;
  const nomeNorm = nomeCorretor.toLowerCase();

  if (nomeNorm.includes('nino')) {
    return {
      valor: Number((baseComissao * 0.4).toFixed(2)),
      regraLabel: '40% direto sobre a base'
    };
  }

  if (nomeNorm.includes('cristina')) {
    return {
      valor: Number((baseApos5 * 0.5).toFixed(2)),
      regraLabel: '50% após desc. 5% sobre a base'
    };
  }

  const encontrado = corretoresLista.find((c) => c.nome.toLowerCase() === nomeNorm);
  if (encontrado && !encontrado.comissaoADefinir && typeof encontrado.comissaoPadrao === 'number') {
    return {
      valor: Number(((baseApos5 * encontrado.comissaoPadrao) / 100).toFixed(2)),
      regraLabel: `${encontrado.comissaoPadrao}% após desc. 5% sobre a base`
    };
  }

  return {
    valor: null,
    regraLabel: 'A definir'
  };
}

export function getNomesCorretoresContrato(contrato: ContratoLocacaoCompleto): string[] {
  if (Array.isArray(contrato.corretoresResponsaveis)) {
    return contrato.corretoresResponsaveis;
  }
  return contrato.corretorResponsavel ? [contrato.corretorResponsavel] : [];
}

export function isComissaoCorretorPaga(contrato: ContratoLocacaoCompleto, nomeCorretor: string): boolean {
  return Boolean(contrato.comissoesPagas?.[nomeCorretor]);
}

export function obterComissoesContrato(
  contrato: ContratoLocacaoCompleto,
  corretoresLista: Corretor[] = []
): ComissaoCorretorCalculada[] {
  const nomes = getNomesCorretoresContrato(contrato);
  const { baseComissao } = calcularBasePagamentoLocacao(contrato.valores);
  return nomes.map((nome) => {
    const { valor, regraLabel } = calcularComissaoCorretor(nome, baseComissao, corretoresLista);
    return {
      nome,
      valor,
      regraLabel,
      pago: isComissaoCorretorPaga(contrato, nome)
    };
  });
}

export function contratoTemComissaoPendente(contrato: ContratoLocacaoCompleto): boolean {
  const nomes = getNomesCorretoresContrato(contrato);
  return nomes.some((nome) => !isComissaoCorretorPaga(contrato, nome));
}

export function contratoTemTodasComissoesPagas(contrato: ContratoLocacaoCompleto): boolean {
  const nomes = getNomesCorretoresContrato(contrato);
  return nomes.length > 0 && nomes.every((nome) => isComissaoCorretorPaga(contrato, nome));
}

export interface ResumoCalculoAluguel {
  aluguelBase: number;
  valorCondominio: number;
  valorIptu: number;
  valorDiversos: number;
  valorDebito: number;
  tipoDebito: 'acrescentar' | 'descontar';
  taxaBoletoTipo: 'porcentagem' | 'real';
  taxaBoletoPct: number;
  valorTaxaBoleto: number;
  taxaPrimeiraLocacaoPct: number;
  valorPagamentoLocacao: number;
  baseCalculoComissao: number;
  taxaAdmPct: number;
  valorTaxaAdm: number;
  valorGarantiasSomadasAluguel: number;
  valorSegurosCotadosSomados: number;
  valorItensDiversos: number;
  totalMensalRecorrente: number;
  somaTodosValores: number;
}

export function calcularComposicaoAluguel(
  valores: ContratoLocacaoCompleto['valores'],
  checklist?: ChecklistAbertura
): ResumoCalculoAluguel {
  const aluguelBase = Number(valores.aluguel) || 0;
  const valorCondominio = Number(valores.valorCondominio) || 0;
  const valorIptu = Number(valores.valorIptu) || 0;
  const valorDiversos = Number(valores.valorDiversos) || 0;
  const valorDebito = Number(valores.valorDebito) || 0;
  const tipoDebito = valores.tipoDebito || 'acrescentar';

  const somarCondominio = valores.somarCondominio !== false;
  const somarIptu = valores.somarIptu !== false;
  const somarDiversos = valores.somarDiversos !== false;
  const somarDebito = valores.somarDebito !== false;
  const somarTaxaBoleto = valores.somarTaxaBoleto !== false;

  const valorItensDiversos = Number(
    (valores.itensDiversos || [])
      .filter((item) => item.somar !== false && Number(item.valor) > 0)
      .reduce((acc, item) => acc + (Number(item.valor) || 0), 0)
      .toFixed(2)
  );

  const debitoComSinal = !somarDebito
    ? 0
    : tipoDebito === 'descontar'
      ? -valorDebito
      : valorDebito;

  const taxaBoletoTipo = valores.taxaBoletoTipo || 'porcentagem';
  const taxaBoletoPct = Number(valores.taxaBoletoPorcentagem) || 0;
  const valorTaxaBoleto =
    taxaBoletoTipo === 'real'
      ? Number((Number(valores.taxaBoletoValorFixo) || 0).toFixed(2))
      : Number(((aluguelBase * taxaBoletoPct) / 100).toFixed(2));

  const {
    baseComissao,
    pagamentoLocacaoGerado,
    pctPrimeiraLocacao
  } = calcularBasePagamentoLocacao(valores);

  const taxaAdmPct = Number(valores.taxaAdmPorcentagem) || 0;
  const valorTaxaAdm = Number(((aluguelBase * taxaAdmPct) / 100).toFixed(2));

  let valorGarantiasSomadasAluguel = 0;
  let valorSegurosCotadosSomados = 0;
  if (checklist) {
    const ativos = obterTiposGarantiaAtivos(checklist);
    for (const tipo of ['seguro_fianca', 'manoel_jeronimo'] as const) {
      if (ativos.includes(tipo)) {
        const det = checklist.garantidoresDetalhes?.[tipo];
        if (det?.somarNoAluguel && Number(det.valor) > 0) {
          valorGarantiasSomadasAluguel += Number(det.valor) || 0;
        }
      }
    }
    valorGarantiasSomadasAluguel = Number(valorGarantiasSomadasAluguel.toFixed(2));

    for (const cot of [checklist.cotacaoSeguroIncendio, checklist.cotacaoSeguroFianca]) {
      if (
        cot &&
        cot.status !== 'nao_aplicavel' &&
        (cot.modalidadePagamento || 'mensal') === 'mensal' &&
        cot.somarNoAluguel === true &&
        Number(cot.valorCotacao) > 0
      ) {
        valorSegurosCotadosSomados += Number(cot.valorCotacao) || 0;
      }
    }
    valorSegurosCotadosSomados = Number(valorSegurosCotadosSomados.toFixed(2));
  }

  const totalMensalRecorrente = Number(
    Math.max(
      0,
      aluguelBase +
        (somarCondominio ? valorCondominio : 0) +
        (somarIptu ? valorIptu : 0) +
        (somarDiversos ? valorDiversos : 0) +
        valorItensDiversos +
        debitoComSinal +
        (somarTaxaBoleto ? valorTaxaBoleto : 0) +
        valorGarantiasSomadasAluguel +
        valorSegurosCotadosSomados
    ).toFixed(2)
  );
  const somaTodosValores = Number((totalMensalRecorrente + valorTaxaAdm).toFixed(2));

  return {
    aluguelBase,
    valorCondominio,
    valorIptu,
    valorDiversos,
    valorDebito,
    tipoDebito,
    taxaBoletoTipo,
    taxaBoletoPct,
    valorTaxaBoleto,
    taxaPrimeiraLocacaoPct: pctPrimeiraLocacao,
    valorPagamentoLocacao: pagamentoLocacaoGerado,
    baseCalculoComissao: baseComissao,
    taxaAdmPct,
    valorTaxaAdm,
    valorGarantiasSomadasAluguel,
    valorSegurosCotadosSomados,
    valorItensDiversos,
    totalMensalRecorrente,
    somaTodosValores
  };
}

const NOMES_MESES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro'
];

export function competenciaAtual(): string {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  return `${ano}-${mes}`;
}

export function formatarCompetenciaLabel(competencia: string): string {
  const match = competencia.match(/^(\d{4})-(\d{2})$/);
  if (!match) return competencia;
  const [, ano, mesStr] = match;
  const mesIdx = Number(mesStr) - 1;
  const nomeMes = NOMES_MESES_PT[mesIdx] || mesStr;
  return `${nomeMes} de ${ano}`;
}

export function extrairCompetenciaContrato(contrato: ContratoLocacaoCompleto): string {
  const inicio = contrato.vigencia?.inicio?.trim();
  const matchBr = inicio?.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (matchBr) {
    return `${matchBr[3]}-${matchBr[2]}`;
  }
  const criacao = contrato.dataCriacao?.trim();
  const matchIso = criacao?.match(/^(\d{4})-(\d{2})/);
  if (matchIso) {
    return `${matchIso[1]}-${matchIso[2]}`;
  }
  return competenciaAtual();
}

export function gerarIdFechamento(competencia: string, corretorNome: string): string {
  const slug = corretorNome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `fech_${competencia}_${slug || 'geral'}`;
}

export type SituacaoVisualComissao = 'paga' | 'pendente_abertura' | 'a_pagar_fechado';

export interface ItemComissaoContratoMes {
  contrato: ContratoLocacaoCompleto;
  corretorNome: string;
  aluguelBase: number;
  pctPrimeiraLocacao: number;
  baseComissao: number;
  valorComissao: number;
  regraLabel: string;
  pago: boolean;
  emAbertura: boolean;
  situacaoVisual: SituacaoVisualComissao;
}

export interface ResumoFechamentoMensalCorretor {
  corretorNome: string;
  competencia: string;
  itensContratos: ItemComissaoContratoMes[];
  movimentos: ComissaoMovimento[];
  totalContratosGerado: number;
  totalContratosPago: number;
  totalContratosAPagar: number;
  totalContratosEmAbertura: number;
  totalContratosFechadosAPagar: number;
  totalCreditos: number;
  totalDebitos: number;
  saldoLiquido: number;
  saldoRestanteAPagar: number;
}

export function calcularResumoFechamentoCorretor(params: {
  corretorNome: string;
  competencia: string;
  contratos: ContratoLocacaoCompleto[];
  movimentos: ComissaoMovimento[];
  corretoresLista: Corretor[];
  incluirEmAbertura: boolean;
}): ResumoFechamentoMensalCorretor {
  const { corretorNome, competencia, contratos, movimentos, corretoresLista, incluirEmAbertura } = params;
  const nomeAlvoNorm = corretorNome.trim().toLowerCase();

  const itensContratos: ItemComissaoContratoMes[] = [];

  for (const contrato of contratos) {
    const compContrato = extrairCompetenciaContrato(contrato);
    if (compContrato !== competencia) continue;

    const emAbertura = contrato.status === 'pendente' && contrato.processoAtivo === 'abertura';
    if (emAbertura && !incluirEmAbertura) continue;

    const comissoes = obterComissoesContrato(contrato, corretoresLista);
    const achada = comissoes.find((c) => c.nome.trim().toLowerCase() === nomeAlvoNorm);
    if (!achada) continue;

    const { baseComissao, pctPrimeiraLocacao } = calcularBasePagamentoLocacao(contrato.valores);
    const valorComissao = Number(achada.valor ?? 0);
    const pago = Boolean(achada.pago);
    const situacaoVisual: SituacaoVisualComissao = pago
      ? 'paga'
      : emAbertura
        ? 'pendente_abertura'
        : 'a_pagar_fechado';

    itensContratos.push({
      contrato,
      corretorNome: achada.nome,
      aluguelBase: Number(contrato.valores.aluguel) || 0,
      pctPrimeiraLocacao,
      baseComissao,
      valorComissao,
      regraLabel: achada.regraLabel,
      pago,
      emAbertura,
      situacaoVisual
    });
  }

  const movimentosCorretor = movimentos.filter(
    (m) => m.competencia === competencia && m.corretorNome.trim().toLowerCase() === nomeAlvoNorm
  );

  let totalContratosGerado = 0;
  let totalContratosPago = 0;
  let totalContratosAPagar = 0;
  let totalContratosEmAbertura = 0;
  let totalContratosFechadosAPagar = 0;

  for (const item of itensContratos) {
    totalContratosGerado += item.valorComissao;
    if (item.pago) {
      totalContratosPago += item.valorComissao;
    } else {
      totalContratosAPagar += item.valorComissao;
      if (item.emAbertura) totalContratosEmAbertura += item.valorComissao;
      else totalContratosFechadosAPagar += item.valorComissao;
    }
  }

  const totalCreditos = movimentosCorretor
    .filter((m) => m.tipo === 'credito')
    .reduce((acc, m) => acc + (Number(m.valor) || 0), 0);
  const totalDebitos = movimentosCorretor
    .filter((m) => m.tipo === 'debito')
    .reduce((acc, m) => acc + (Number(m.valor) || 0), 0);

  const arred = (n: number) => Number(n.toFixed(2));
  const saldoLiquido = arred(totalContratosGerado + totalCreditos - totalDebitos);
  const saldoRestanteAPagar = arred(totalContratosAPagar + totalCreditos - totalDebitos);

  return {
    corretorNome,
    competencia,
    itensContratos,
    movimentos: movimentosCorretor,
    totalContratosGerado: arred(totalContratosGerado),
    totalContratosPago: arred(totalContratosPago),
    totalContratosAPagar: arred(totalContratosAPagar),
    totalContratosEmAbertura: arred(totalContratosEmAbertura),
    totalContratosFechadosAPagar: arred(totalContratosFechadosAPagar),
    totalCreditos: arred(totalCreditos),
    totalDebitos: arred(totalDebitos),
    saldoLiquido,
    saldoRestanteAPagar
  };
}
