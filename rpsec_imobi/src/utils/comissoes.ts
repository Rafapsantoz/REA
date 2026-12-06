import { ContratoLocacaoCompleto, Corretor } from '../types';

export interface ComissaoCorretorCalculada {
  nome: string;
  valor: number | null;
  regraLabel: string;
  pago: boolean;
}

/**
 * Regra de locação confirmada pela diretoria:
 * - Desconto base de 5% sobre o 1º aluguel (valorAluguel * 0.95).
 * - Nino: 40% sobre o valor após o desconto de 5%.
 * - Cristina: 50% (dividido ao meio) sobre o valor após o desconto de 5%.
 * - Aluguéis compostos (Nino + Cristina): aplica exatamente a mesma regra para cada um.
 * - Demais corretores: utiliza comissaoPadrao (%) cadastrada se houver; senão "A definir".
 */
export function calcularComissaoCorretor(
  nomeCorretor: string,
  valorAluguel: number,
  corretoresLista: Corretor[] = []
): { valor: number | null; regraLabel: string } {
  const baseApos5 = valorAluguel * 0.95;
  const nomeNorm = nomeCorretor.toLowerCase();

  if (nomeNorm.includes('nino')) {
    return {
      valor: Number((baseApos5 * 0.4).toFixed(2)),
      regraLabel: '40% após desc. 5%'
    };
  }

  if (nomeNorm.includes('cristina')) {
    return {
      valor: Number((baseApos5 * 0.5).toFixed(2)),
      regraLabel: '50% após desc. 5%'
    };
  }

  const encontrado = corretoresLista.find(
    c => c.nome.toLowerCase() === nomeNorm
  );
  if (encontrado && !encontrado.comissaoADefinir && typeof encontrado.comissaoPadrao === 'number') {
    return {
      valor: Number(((baseApos5 * encontrado.comissaoPadrao) / 100).toFixed(2)),
      regraLabel: `${encontrado.comissaoPadrao}% após desc. 5%`
    };
  }

  return {
    valor: null,
    regraLabel: 'A definir'
  };
}

export function getNomesCorretoresContrato(contrato: ContratoLocacaoCompleto): string[] {
  if (contrato.corretoresResponsaveis && contrato.corretoresResponsaveis.length > 0) {
    return contrato.corretoresResponsaveis;
  }
  return contrato.corretorResponsavel ? [contrato.corretorResponsavel] : ['Manoel Jerônimo'];
}

export function isComissaoCorretorPaga(contrato: ContratoLocacaoCompleto, nomeCorretor: string): boolean {
  return Boolean(contrato.comissoesPagas?.[nomeCorretor]);
}

export function obterComissoesContrato(
  contrato: ContratoLocacaoCompleto,
  corretoresLista: Corretor[] = []
): ComissaoCorretorCalculada[] {
  const nomes = getNomesCorretoresContrato(contrato);
  return nomes.map((nome) => {
    const { valor, regraLabel } = calcularComissaoCorretor(nome, contrato.valores.aluguel || 0, corretoresLista);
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
  return nomes.some(nome => !isComissaoCorretorPaga(contrato, nome));
}

export function contratoTemTodasComissoesPagas(contrato: ContratoLocacaoCompleto): boolean {
  const nomes = getNomesCorretoresContrato(contrato);
  return nomes.length > 0 && nomes.every(nome => isComissaoCorretorPaga(contrato, nome));
}

export interface ResumoCalculoAluguel {
  aluguelBase: number;
  valorCondominio: number;
  valorIptu: number;
  valorDiversos: number;
  taxaBoletoPct: number;
  valorTaxaBoleto: number;
  taxaPrimeiraLocacaoPct: number;
  valorTaxaPrimeiraLocacao: number;
  taxaAdmPct: number;
  valorTaxaAdm: number;
  totalMensalRecorrente: number;
  somaTodosValores: number;
}

export function calcularComposicaoAluguel(valores: ContratoLocacaoCompleto['valores']): ResumoCalculoAluguel {
  const aluguelBase = Number(valores.aluguel) || 0;
  const valorCondominio = Number(valores.valorCondominio) || 0;
  const valorIptu = Number(valores.valorIptu) || 0;
  const valorDiversos = Number(valores.valorDiversos) || 0;

  const taxaBoletoPct = Number(valores.taxaBoletoPorcentagem) || 0;
  const taxaPrimeiraLocacaoPct = Number(valores.taxaPrimeiraLocacaoPorcentagem) || 0;
  const taxaAdmPct = Number(valores.taxaAdmPorcentagem) || 0;

  const valorTaxaBoleto = Number(((aluguelBase * taxaBoletoPct) / 100).toFixed(2));
  const valorTaxaPrimeiraLocacao = Number(((aluguelBase * taxaPrimeiraLocacaoPct) / 100).toFixed(2));
  const valorTaxaAdm = Number(((aluguelBase * taxaAdmPct) / 100).toFixed(2));

  const totalMensalRecorrente = Number(
    (aluguelBase + valorCondominio + valorIptu + valorDiversos + valorTaxaBoleto).toFixed(2)
  );
  const somaTodosValores = Number(
    (totalMensalRecorrente + valorTaxaPrimeiraLocacao + valorTaxaAdm).toFixed(2)
  );

  return {
    aluguelBase,
    valorCondominio,
    valorIptu,
    valorDiversos,
    taxaBoletoPct,
    valorTaxaBoleto,
    taxaPrimeiraLocacaoPct,
    valorTaxaPrimeiraLocacao,
    taxaAdmPct,
    valorTaxaAdm,
    totalMensalRecorrente,
    somaTodosValores
  };
}
