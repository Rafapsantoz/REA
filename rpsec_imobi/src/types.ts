export type TipoCliente = 'proprietario' | 'locatario' | 'comprador' | 'lead';

export interface ContratoCliente {
  id: string;
  imovelId: number;
  tipo: 'locacao' | 'venda';
  valor: number;
  vencimentoDia: number;
  statusPagamento: 'em_dia' | 'atrasado' | 'pendente';
  inicio: string;
  fim: string;
  reajusteIndice?: 'IGP-M' | 'IPCA';
}

export interface Cliente {
  id: string;
  nome: string;
  telefone: string; // Ex: "(19) 99303-0194"
  telefoneLimpo: string; // Ex: "19993030194"
  cpfCnpj: string;
  email: string;
  tipo: TipoCliente;
  corretorResponsavel: string;
  statusAtendimento: 'ativo' | 'em_negociacao' | 'finalizado' | 'atencao';
  notas: string[];
  imoveisVinculadosIds: number[];
  contratoAtivo?: ContratoCliente;
  perfilBusca?: {
    tipoImovel: string;
    faixaPrecoMax: number;
    bairroInteresse: string;
  };
}

export interface Imovel {
  id: number;
  codigo: string;
  titulo: string;
  categoria: 'rural' | 'residencial' | 'comercial';
  subtipo: 'Sítio' | 'Fazenda' | 'Chácara' | 'Casa' | 'Apartamento' | 'Galpão' | 'Salão Comercial';
  finalidade: 'venda' | 'locacao';
  bairro: string;
  cidade: string;
  valor: number;
  proprietarioId: string;
  proprietarioNome?: string;
  status: 'disponivel' | 'alugado' | 'vendido' | 'reservado' | 'em_vistoria';
  area: string;
  quartos?: number;
  suites?: number;
  vagas?: number;
  foto: string; // Foto principal / capa
  fotos: string[]; // Galeria completa de fotos para o Carrossel
  diasNoPatio: number;
  descricao?: string;
  localizacaoChave?: string;
  matricula?: string;
  iptuItr?: string;
  aceitaFinanciamento?: boolean;
  taxaAdmLocacao?: number; // Percentual de taxa adm da imobiliária (ex: 10 para 10%)
}

export interface VisitaLead {
  id: string;
  clienteId: string;
  clienteNome: string;
  clienteTelefone: string;
  imovelId: number;
  imovelTitulo: string;
  data: string;
  horario: string;
  corretor: string;
  status: 'agendada' | 'realizada' | 'proposta_enviada' | 'fechado' | 'cancelada';
  valorProposta?: number;
  observacoes: string;
}

// -------------------------------------------------------------
// MÓDULO DE GESTÃO DE CONTRATOS (ABERTURA, PENDÊNCIAS & FECHAMENTO)
// -------------------------------------------------------------

export type StatusContrato = 'pendente' | 'ativo' | 'encerrado';
export type ProcessoContrato = 'abertura' | 'encerramento';

export type TipoComprovacaoRenda =
  | 'holerite'
  | 'ctps'
  | 'irpf'
  | 'fgts'
  | 'renda_informal';

export interface Testemunha {
  nome: string;
  cpf: string;
  email: string;
  telefone?: string;
  estadoCivil?: 'solteiro' | 'casado' | 'divorciado' | 'viuvo';
  docRgCpfCnh?: boolean;
  comprovanteEndereco?: boolean;
  certidaoEstadoCivil?: boolean;
  comprovacaoRendaTipo?: TipoComprovacaoRenda;
  comprovacaoRendaConferida?: boolean;
  extratoFgts?: boolean;
  extratosInformais?: boolean;
}

export interface Morador {
  id: string;
  nome: string;
  cpf: string;
  rg: string;
  telefone?: string;
  email?: string;
  vinculo: string; // Ex: "Cônjuge", "Filho(a)", "Mãe", "Parente", "Outro"
  documentosAnexados?: boolean;
}

export type StatusUtilidade = 'elaborado' | 'pendente' | 'finalizado';

export interface TransferenciaUtilidade {
  procuracaoPreenchida: boolean;
  procuracaoAssinada: boolean;
  elaboracaoProcuracao?: boolean;
  docFotoInquilino: boolean;
  docFotoCorretor: boolean;
  contratoAssinado: boolean;
  contaAntiga: boolean;
  leituraMedidor: string;
  assinaturaOutorgante?: boolean;
  assinaturaOutorgado?: boolean;
  dataEncaminhamento?: string;
  status?: StatusUtilidade;
  docImovelIptuMatricula: boolean;
  dataSolicitacao: string;
  dataFechamento: string;
  concluido: boolean;
  observacoes: string;
}

export type TipoGarantiaPermitida = 'caucao' | 'capitalizacao' | 'seguro_fianca' | 'fiador' | 'manoel_jeronimo';

export interface GarantidorDetalhe {
  quem: string;
  valor?: number;
  profissao?: string;
  estadoCivil?: 'solteiro' | 'casado' | 'divorciado' | 'viuvo';
  rendaEstimada?: number;
  cpf?: string;
  rg?: string;
  endereco?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  cep?: string;
  telefone?: string;
  email?: string;
  possuiConjuge?: boolean;
  conjuge?: ConjugeDados;
  docRgCpfCnh?: boolean;
  comprovanteEndereco?: boolean;
  certidaoEstadoCivil?: boolean;
  comprovacaoRendaHolerite?: boolean;
  comprovacaoRendaIrpfAmbos?: boolean;
  imovelGarantiaEndereco?: string;
  matriculaOuReferencia?: string;
  discriminacaoBemGarantidor?: string;
  somarNoAluguel?: boolean;
  conferido: boolean;
  obs: string;
}

export type GarantidoresDetalhesMap = Partial<Record<TipoGarantiaPermitida, GarantidorDetalhe>>;

export type StatusCotacaoSeguro = 'pendente' | 'cotando' | 'aprovada' | 'contratada' | 'nao_aplicavel';
export type ModalidadePagamentoSeguro = 'mensal' | 'a_vista';

export interface CotacaoSeguroDetalhe {
  status: StatusCotacaoSeguro;
  comoFazer?: string;
  seguradora?: string;
  valorCotacao?: number;
  modalidadePagamento?: ModalidadePagamentoSeguro;
  somarNoAluguel?: boolean;
  numeroPropostaApolice?: string;
  parcelas?: string;
  obs?: string;
}

export interface NotaPromissoriaGarantidor {
  preenchida: boolean;
  assinada: boolean;
  valor?: number;
  qtdVencimento?: string;
  obs?: string;
}

export interface ChecklistAbertura {
  // Bloco 1: Qualificação & Docs Pessoais
  docLocador: boolean;
  docLocadorCompEnd?: boolean;
  docLocadorIptu?: boolean;
  docLocadorEscritura?: boolean;
  docLocatario: boolean;
  estadoCivilTipo: 'solteiro' | 'casado' | 'divorciado' | 'viuvo';
  certidaoEstadoCivil: boolean; // certidão nascimento, casamento, divórcio ou óbito
  comprovanteEndereco: boolean;
  
  // Bloco 2: Renda & Crédito
  comprovacaoRendaTipo: TipoComprovacaoRenda;
  comprovacaoRenda: boolean; // 3 holerites, CTPS + PIS, IRPF, FGTS ou 6 extratos c/c
  comprovacaoRendaExtratoFgts?: boolean;
  comprovacaoRendaInformalExtratos?: boolean;
  analiseCreditoStatus: 'aprovado' | 'ressalvas' | 'reprovado' | 'em_analise';
  analiseCreditoScore: number;

  // Bloco 3: Moradores & Testemunhas
  docMoradores: boolean;
  testemunhasCompletas: boolean;

  // Bloco 4: Informação do Garantidor
  tipoGarantidor: TipoGarantiaPermitida;
  tiposGarantidor?: TipoGarantiaPermitida[];
  garantidoresDetalhes?: GarantidoresDetalhesMap;
  obsGarantidor: string;
  analiseGarantidor: boolean;
  pagamentoBoletoGarantia: boolean;
  
  // Dados da Seguradora e Cotações (Incêndio e Fiança)
  cotacaoSeguroIncendio?: CotacaoSeguroDetalhe;
  cotacaoSeguroFianca?: CotacaoSeguroDetalhe;
  seguradoraNome?: string;
  seguradoraApoliceNumero?: string;
  seguroIncendioCotado: boolean;
  seguroIncendioApolice: boolean;
  seguroIncendioFormaPagamento: 'a_vista' | 'parcelado';
  seguroIncendioValor: number;
  seguroIncendioParcelas: string; // ex: "4x R$ 85,00"
  seguroIncendioObs: string;

  notaPromissoriaPreenchida: boolean;
  notaPromissoriaAssinada: boolean;
  notaPromissoriaValor?: number;
  notaPromissoriaQtdVencimento?: string;
  notaPromissoriaObs?: string;
  notasPromissoriasPorGarantidor?: Partial<Record<TipoGarantiaPermitida, NotaPromissoriaGarantidor>>;

  // Bloco 5: Água e Luz
  transferenciaAgua: TransferenciaUtilidade;
  transferenciaLuz: TransferenciaUtilidade;

  // Bloco 6–9: Laudo, Elaboração de Contrato, Prestador e Lançamento
  elaboracaoContratoLocacao: boolean;
  elaboracaoContratoPrestacao: boolean;
  vistoriaEntradaDataInicio: string;
  vistoriaEntradaDataFim: string;
  vistoriaEntradaLaudoAssinado: boolean;
  vistoriaEntradaFotosAnexadas: boolean;
  vistoriaEntradaObs: string;

  assinaturaContratoLocacao: boolean;
  assinaturaContratoLocador?: boolean;
  assinaturaContratoLocatario?: boolean;
  assinaturaContratoFiador?: boolean;
  assinaturaContratoTestemunhas?: boolean;

  assinaturaContratoPrestacao: boolean;
  assinaturaPrestadorContratado?: boolean;
  assinaturaPrestadorContratante?: boolean;
  assinaturaPrestadorTestemunhas?: boolean;
  obsContratoPrestador?: string;

  fotosImovelSite?: boolean;
  pastaArquivoCriada?: boolean;
  lancadoNoPrograma: boolean;
  obsGerais: string;
  whatsappMensagemInteressado?: string;
  whatsappMensagemProprietario?: string;
}

export type StatusVistoriaSaida = 'pendente' | 'aprovada' | 'aprovado_com_ressalvas' | 'reprovada';
export type StatusBaixaUtilidade = 'pendente' | 'solicitado' | 'finalizado' | 'nao_aplicavel';
export type StatusBaixaSeguro = 'pendente' | 'em_andamento' | 'baixado' | 'nao_aplicavel';
export type StatusNotaPromissoriaEncerramento = 'em_aberto' | 'baixado' | 'nota_protestada';

export interface OrcamentoReparoItem {
  id: number; // 1 a 3
  fornecedor: string;
  descricao: string;
  valor: number;
  selecionado?: boolean;
  concluido?: boolean;
}

export interface ChecklistEncerramento {
  comunicacaoFeita?: boolean;
  reciboEntregaChavesAssinado?: boolean;
  comunicacaoDataSolicitada: string;
  comunicacaoDataSaida: string;
  comunicacaoMotivo: string;
  comunicacaoObs: string;

  vistoriaSaidaRealizada: boolean;
  vistoriaSaidaData: string;
  vistoriaStatus?: StatusVistoriaSaida;
  vistoriaSaidaFotosDevolucao: boolean;
  vistoriaSaidaComparadoEntrada: boolean;
  vistoriaSaidaObs: string;

  orcamentoReparosNecessita: boolean;
  orcamentoReparosDescricao: string;
  orcamentoReparosValor: number;
  orcamentoReparosAprovadoInquilino: boolean;
  orcamentosReparos?: OrcamentoReparoItem[];
  reparosFeitos?: boolean;

  baixaFaturaAguaLeituraFinal: string;
  baixaFaturaAguaQuitada: boolean;
  baixaFaturaAguaConcluida: boolean;
  baixaFaturaAguaDataSolicitacao?: string;
  baixaFaturaAguaStatus?: StatusBaixaUtilidade;
  baixaFaturaAguaObs?: string;

  baixaFaturaCpflLeituraFinal: string;
  baixaFaturaCpflQuitada: boolean;
  baixaFaturaCpflConcluida: boolean;
  baixaFaturaCpflDataSolicitacao?: string;
  baixaFaturaCpflStatus?: StatusBaixaUtilidade;
  baixaFaturaCpflObs?: string;

  boletimOcorrenciaHouve: boolean;
  boletimOcorrenciaNaoHouve?: boolean;
  boletimOcorrenciaNumero: string;
  boletimOcorrenciaMotivo: string;
  boletimOcorrenciaData?: string;
  boletimOcorrenciaStatus?: 'pendente' | 'em_andamento' | 'sem_ocorrencia' | 'finalizado';
  boletimOcorrenciaObs?: string;
  boletimOcorrenciaDataOk?: boolean;
  boletimOcorrenciaStatusOk?: boolean;
  boletimOcorrenciaObsOk?: boolean;

  baixaSeguroGarantidor: boolean;
  baixaSeguroDataContato?: string;
  baixaSeguroStatus?: StatusBaixaSeguro;
  baixaSeguroObs?: string;

  baixaSeguroIncendio: boolean;
  baixaSeguroIncendioDataContato?: string;
  baixaSeguroIncendioStatus?: StatusBaixaSeguro;
  baixaSeguroIncendioObs?: string;

  baixaNotaPromissoria: boolean;
  naoHouvePromissoria?: boolean;
  notaPromissoriaDataBaixa?: string;
  notaPromissoriaStatus?: StatusNotaPromissoriaEncerramento;
  notaPromissoriaObs?: string;

  baixaNoPrograma: boolean;

  reembolsoCaucaoValorInicial: number;
  reembolsoCaucaoDescontoReparos: number;
  reembolsoCaucaoDescontoFaturas: number;
  reembolsoCaucaoValorDevolvido: number;
  reembolsoCaucaoPago: boolean;
  reembolsoCaucaoTermoAssinado: boolean;
  reembolsoData?: string;
  reembolsoStatusPagamento?: 'pendente' | 'pago' | 'nao_aplicavel';
  reembolsoCaucaoObs?: string;

  dataFinalLocacao: string;
  obsSaida: string;
}

export interface PastaDigital {
  id: string;
  nome: string;
  parentId: string | null; // null apenas para o diretório principal "Arquivo"
  criadaEm: string;
}

export interface AnexoArquivo {
  id: string;
  nome: string;
  categoria?: 'contrato' | 'doc_locatario' | 'testemunhas' | 'moradores' | 'procuracao_sabesp' | 'procuracao_cpfl' | 'seguro' | 'vistoria_entrada' | 'vistoria_saida' | 'comprovante' | 'geral';
  pastaId?: string; // undefined ou 'root_arquivo' aponta para o diretório raiz "Arquivo"
  tipoMime?: string;
  url?: string;
  storagePath?: string;
  tamanho: string;
  dataUpload: string;
}

export type PerfilCargo = 'corretor' | 'comercial' | 'financeiro' | 'operacional' | 'geral';

export interface CargoFuncao {
  nome: string;
  perfil: PerfilCargo;
}

export interface EnderecoColaborador {
  cep?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  uf?: string;
}

export interface Corretor {
  id: string;
  nome: string;
  creci?: string; // Opcional (suporta estagiários e equipe não-corretor)
  email?: string; // Opcional
  telefone?: string; // Opcional
  cpf?: string;
  rg?: string;
  dataNascimento?: string;
  dataAdmissao?: string;
  cargo: string; // Ex: "Corretor de Imóveis", "Auxiliar Financeiro", etc.
  perfilFuncao?: PerfilCargo; // Perfil operacional da função
  endereco?: EnderecoColaborador;
  areaAtuacao?: string; // Ex: Contas a pagar/receber, Vistorias, Recepção
  chavePix?: string; // Opcional (financeiro/reembolsos)
  turnoHorario?: string; // Ex: 08h às 18h (operacional)
  especialidades?: string[]; // Opcional / descontinuado a pedido do cliente
  comissaoPadrao?: number; // Percentual se definido, ex: 50%
  comissaoADefinir?: boolean; // Flag para regra de comissão a definir pelo Manoel
  status: 'ativo' | 'inativo'; // Status na equipe
  dataCadastro: string;
  totalContratos?: number;
  totalImoveis?: number;
  avatarUrl?: string;
  bio?: string; // Informações adicionais
  informacoesAdicionais?: string; // Informações adicionais
}

export type TipoPessoa = 'fisica' | 'juridica';
export type FormaRecebimento = 'pix' | 'dinheiro' | 'ted';

export interface SocioEmpresa {
  id: string;
  nome: string;
  cpf: string;
  rg?: string;
  profissao?: string;
  telefone: string;
  email?: string;
}

export interface PessoaJuridicaDados {
  razaoSocial: string;
  cnpj: string;
  ie?: string;
  im?: string;
  endereco: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  cep?: string;
  telefone: string;
  email: string;
  site?: string;
  socios?: SocioEmpresa[];
}

export interface ConjugeDados {
  nome: string;
  cpf: string;
  rg?: string;
  profissao?: string;
  rendaEstimada?: number;
  mesmoEnderecoTitular?: boolean;
  endereco?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  cep?: string;
  telefone?: string;
  email?: string;
  regimeBens?: string;
}

export interface FotoImovelContrato {
  id: string;
  nome: string;
  url: string;
  dataUpload: string;
}

export interface LocatarioAdicional {
  id: string;
  nome: string;
  cpf: string;
  rg?: string;
  profissao?: string;
  rendaEstimada?: number;
  estadoCivil?: string;
  enderecoCorrespondencia?: string;
  bairro?: string;
  cidade?: string;
  cep?: string;
  telefone: string;
  email?: string;
}

export interface DebitoCatalogoItem {
  id: string;
  descricao: string;
}

export interface ItemComposicaoAluguel {
  id: string;
  descricao: string;
  valor: number;
  somar: boolean;
}

export interface ContratoLocacaoCompleto {
  id: string;
  numeroOrdem: string; // Ex: "85"
  imovelId: number;
  imovelCep?: string;
  imovelEndereco: string;
  imovelNumero?: string;
  imovelComplemento?: string;
  imovelBairro: string;
  imovelCidade: string;
  fotosImovel?: FotoImovelContrato[];
  corretorResponsavel?: string; // Nome ou ID do corretor principal
  corretoresResponsaveis?: string[]; // Lista de corretores responsáveis (pode ser mais de um)
  comissoesPagas?: Record<string, boolean>; // Status de pagamento da comissão por corretor
  obsComissao?: string;
  
  status: StatusContrato; // 'pendente' | 'ativo' | 'encerrado'
  processoAtivo: ProcessoContrato; // 'abertura' | 'encerramento'
  
  locador: {
    tipoPessoa?: TipoPessoa;
    nome: string;
    cpf: string;
    rg: string;
    profissao?: string;
    estadoCivil?: string;
    enderecoCorrespondencia?: string;
    numero?: string;
    complemento?: string;
    bairro?: string;
    cidade?: string;
    cep?: string;
    telefone: string;
    email: string;
    formaRecebimento?: FormaRecebimento;
    dadosBancariosPix: string;
    beneficiario?: string;
    dadosBancariosTed?: {
      banco?: string;
      agencia?: string;
      conta?: string;
      tipoConta?: 'corrente' | 'poupanca';
      titular?: string;
      beneficiario?: string;
    };
    empresa?: PessoaJuridicaDados;
    conjuge?: ConjugeDados;
  };

  locatario: {
    tipoPessoa?: TipoPessoa;
    nome: string;
    cpf: string;
    rg: string;
    profissao: string;
    rendaEstimada: number;
    estadoCivil: 'solteiro' | 'casado' | 'divorciado' | 'viuvo';
    enderecoCorrespondencia: string;
    numero?: string;
    complemento?: string;
    bairro?: string;
    cidade?: string;
    cep?: string;
    telefone: string;
    email: string;
    empresa?: PessoaJuridicaDados;
    conjuge?: ConjugeDados;
  };

  segundoLocatario?: LocatarioAdicional;
  locatariosAdicionais?: LocatarioAdicional[];

  testemunhas: Testemunha[];
  moradores: Morador[];

  valores: {
    aluguel: number; // Valor base mensal do imóvel
    valorDiversos?: number;
    itensDiversos?: ItemComposicaoAluguel[];
    valorCondominio?: number;
    valorIptu?: number;
    valorDebito?: number;
    tipoDebito?: 'acrescentar' | 'descontar';
    somarCondominio?: boolean;
    somarIptu?: boolean;
    somarDiversos?: boolean;
    somarDebito?: boolean;
    somarTaxaBoleto?: boolean;
    taxaBoletoTipo?: 'porcentagem' | 'real';
    taxaBoletoPorcentagem?: number;
    taxaBoletoValorFixo?: number;
    taxaPrimeiraLocacaoPorcentagem?: number;
    taxaAdmPorcentagem: number;
    vencimentoDia: number;
    repasseDia: number;
    caucaoValor?: number;
  };

  vigencia: {
    inicio: string; // Ex: "20/11/2026"
    fim: string; // Ex: "20/11/2027"
    meses: number;
  };

  checklistAbertura: ChecklistAbertura;
  checklistEncerramento: ChecklistEncerramento;
  pastasDigitais?: PastaDigital[];
  anexos: AnexoArquivo[];
  dataCriacao?: string;
}

export interface PastaArquivoContrato {
  id: string;
  contratoId?: string | null;
  numeroOrdem: string;
  locatarioNome: string;
  statusContrato: StatusContrato;
  contratoExcluido?: boolean;
  pastasDigitais: PastaDigital[];
  anexos: AnexoArquivo[];
}

export interface DadosImobiliaria {
  nomeFantasia: string;
  creci: string;
  regiaoCreci: string;
  email: string;
  telefone: string;
  site?: string;
  endereco?: string;
  cidade: string;
  observacaoSede: string;
}

export type TipoMovimentoComissao = 'credito' | 'debito';
export type StatusMovimentoComissao = 'pendente' | 'compensado';

export interface ComissaoMovimento {
  id: string;
  competencia: string; // Ex: "2026-12"
  corretorNome: string;
  tipo: TipoMovimentoComissao;
  descricao: string;
  valor: number;
  dataLancamento: string; // DD/MM/AAAA
  contratoNumero?: string;
  status: StatusMovimentoComissao;
  observacao?: string;
  criadoEm?: string;
}

export interface ComissaoFechamentoMensal {
  id: string;
  competencia: string; // Ex: "2026-12"
  corretorNome: string;
  status: 'aberto' | 'fechado';
  incluiuEmAbertura: boolean;
  totalContratos: number;
  totalCreditos: number;
  totalDebitos: number;
  valorLiquido: number;
  totalContratosQtd: number;
  observacao?: string;
  fechadoEm?: string;
}
