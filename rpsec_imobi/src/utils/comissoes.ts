import { ChecklistAbertura, ContratoLocacaoCompleto, Corretor } from '../types';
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
 * - Desconto base de 5% (base * 0.95).
 * - Nino: 40% após desconto de 5%.
 * - Cristina: 50% após desconto de 5%.
 * - Demais corretores: utiliza comissaoPadrao (%) cadastrada; senão "A definir".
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
      valor: Number((baseApos5 * 0.4).toFixed(2)),
      regraLabel: '40% após desc. 5% (s/ base)'
    };
  }

  if (nomeNorm.includes('cristina')) {
    return {
      valor: Number((baseApos5 * 0.5).toFixed(2)),
      regraLabel: '50% após desc. 5% (s/ base)'
    };
  }

  const encontrado = corretoresLista.find((c) => c.nome.toLowerCase() === nomeNorm);
  if (encontrado && !encontrado.comissaoADefinir && typeof encontrado.comissaoPadrao === 'number') {
    return {
      valor: Number(((baseApos5 * encontrado.comissaoPadrao) / 100).toFixed(2)),
      regraLabel: `${encontrado.comissaoPadrao}% após desc. 5% (s/ base)`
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
  const debitoComSinal = tipoDebito === 'descontar' ? -valorDebito : valorDebito;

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
  }

  const totalMensalRecorrente = Number(
    Math.max(
      0,
      aluguelBase +
        valorCondominio +
        valorIptu +
        valorDiversos +
        debitoComSinal +
        valorTaxaBoleto +
        valorGarantiasSomadasAluguel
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
    totalMensalRecorrente,
    somaTodosValores
  };
}
