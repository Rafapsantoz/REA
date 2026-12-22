import { supabase } from '../lib/supabase';
import {
  AnexoArquivo,
  CargoFuncao,
  Cliente,
  ComissaoFechamentoMensal,
  ComissaoMovimento,
  ContratoLocacaoCompleto,
  Corretor,
  DadosImobiliaria,
  DebitoCatalogoItem,
  Imovel,
  PastaArquivoContrato,
  PastaDigital,
  PerfilCargo,
  StatusContrato,
  VisitaLead
} from '../types';

export const EMPRESA_ID_PADRAO = 'principal';

export interface EmpresaConfigRow {
  id: string;
  nome_fantasia: string;
  creci: string;
  regiao_creci: string;
  email: string;
  telefone: string;
  site: string;
  endereco: string;
  cidade: string;
  observacao_sede: string;
}

export interface CargoRow {
  id?: string;
  empresa_id: string;
  nome: string;
  perfil: PerfilCargo;
}

export interface CorretorRow {
  id: string;
  empresa_id: string;
  nome: string;
  creci: string;
  email: string;
  telefone: string;
  cpf: string | null;
  rg: string | null;
  data_nascimento: string | null;
  data_admissao: string | null;
  cargo: string;
  perfil_funcao: PerfilCargo;
  endereco: Corretor['endereco'] | null;
  area_atuacao: string | null;
  chave_pix: string | null;
  turno_horario: string | null;
  comissao_padrao: number | null;
  comissao_a_definir: boolean;
  status: 'ativo' | 'inativo';
  data_cadastro: string;
  total_contratos: number;
  total_imoveis: number;
  avatar_url: string | null;
  bio: string | null;
  informacoes_adicionais: string | null;
}

export interface ContratoRow {
  id: string;
  empresa_id: string;
  numero_ordem: string;
  imovel_id: number;
  imovel_endereco: string;
  imovel_bairro: string;
  imovel_cidade: string;
  fotos_imovel: ContratoLocacaoCompleto['fotosImovel'];
  corretor_responsavel: string;
  corretores_responsaveis: string[];
  comissoes_pagas: Record<string, boolean>;
  status: ContratoLocacaoCompleto['status'];
  processo_ativo: ContratoLocacaoCompleto['processoAtivo'];
  locador: ContratoLocacaoCompleto['locador'];
  locatario: ContratoLocacaoCompleto['locatario'];
  segundo_locatario: ContratoLocacaoCompleto['segundoLocatario'] | null;
  locatarios_adicionais: ContratoLocacaoCompleto['locatariosAdicionais'];
  testemunhas: ContratoLocacaoCompleto['testemunhas'];
  moradores: ContratoLocacaoCompleto['moradores'];
  valores: ContratoLocacaoCompleto['valores'];
  vigencia: ContratoLocacaoCompleto['vigencia'];
  checklist_abertura: ContratoLocacaoCompleto['checklistAbertura'];
  checklist_encerramento: ContratoLocacaoCompleto['checklistEncerramento'];
  pastas_digitais?: ContratoLocacaoCompleto['pastasDigitais'];
  anexos: ContratoLocacaoCompleto['anexos'];
  created_at?: string;
}

export interface ComissaoMovimentoRow {
  id: string;
  empresa_id: string;
  competencia: string;
  corretor_nome: string;
  tipo: ComissaoMovimento['tipo'];
  descricao: string;
  valor: number;
  data_lancamento: string;
  contrato_numero?: string | null;
  status: ComissaoMovimento['status'];
  observacao?: string | null;
  created_at?: string;
}

export interface ComissaoFechamentoRow {
  id: string;
  empresa_id: string;
  competencia: string;
  corretor_nome: string;
  status: ComissaoFechamentoMensal['status'];
  incluiu_em_abertura: boolean;
  total_contratos: number;
  total_creditos: number;
  total_debitos: number;
  valor_liquido: number;
  total_contratos_qtd: number;
  observacao?: string | null;
  fechado_em?: string | null;
}

export interface PastaArquivoContratoRow {
  id: string;
  empresa_id: string;
  contrato_id: string | null;
  numero_ordem: string;
  locatario_nome: string;
  status_contrato: StatusContrato;
  contrato_excluido: boolean;
  pastas_digitais: PastaDigital[];
  anexos: AnexoArquivo[];
}

export interface ImovelRow {
  id: number;
  empresa_id: string;
  codigo: string;
  titulo: string;
  categoria: Imovel['categoria'];
  subtipo: Imovel['subtipo'];
  finalidade: Imovel['finalidade'];
  bairro: string;
  cidade: string;
  valor: number;
  proprietario_id: string;
  proprietario_nome: string;
  status: Imovel['status'];
  area: string;
  quartos: number;
  suites: number;
  vagas: number;
  foto: string;
  fotos: string[];
  dias_no_patio: number;
  descricao: string;
  localizacao_chave: string;
  matricula: string;
  iptu_itr: string;
  aceita_financiamento: boolean;
  taxa_adm_locacao: number | null;
}

export interface ClienteRow {
  id: string;
  empresa_id: string;
  nome: string;
  telefone: string;
  telefone_limpo: string;
  cpf_cnpj: string;
  email: string;
  tipo: Cliente['tipo'];
  corretor_responsavel: string;
  status_atendimento: Cliente['statusAtendimento'];
  notas: string[];
  imoveis_vinculados_ids: number[];
  contrato_ativo: Cliente['contratoAtivo'] | null;
  perfil_busca: Cliente['perfilBusca'] | null;
}

export interface VisitaRow {
  id: string;
  empresa_id: string;
  cliente_id: string;
  cliente_nome: string;
  cliente_telefone: string;
  imovel_id: number;
  imovel_titulo: string;
  data: string;
  horario: string;
  corretor: string;
  status: VisitaLead['status'];
  valor_proposta: number | null;
  observacoes: string;
}

function mapEmpresaFromRow(row: EmpresaConfigRow): DadosImobiliaria {
  return {
    nomeFantasia: row.nome_fantasia,
    creci: row.creci,
    regiaoCreci: row.regiao_creci,
    email: row.email,
    telefone: row.telefone,
    site: row.site || '',
    endereco: row.endereco || '',
    cidade: row.cidade,
    observacaoSede: row.observacao_sede || ''
  };
}

function mapCorretorFromRow(row: CorretorRow): Corretor {
  return {
    id: row.id,
    nome: row.nome,
    creci: row.creci || '',
    email: row.email || '',
    telefone: row.telefone || '',
    cpf: row.cpf || undefined,
    rg: row.rg || undefined,
    dataNascimento: row.data_nascimento || undefined,
    dataAdmissao: row.data_admissao || undefined,
    cargo: row.cargo,
    perfilFuncao: row.perfil_funcao,
    endereco: row.endereco || undefined,
    areaAtuacao: row.area_atuacao || undefined,
    chavePix: row.chave_pix || undefined,
    turnoHorario: row.turno_horario || undefined,
    comissaoPadrao: row.comissao_padrao !== null ? Number(row.comissao_padrao) : undefined,
    comissaoADefinir: row.comissao_a_definir,
    status: row.status,
    dataCadastro: row.data_cadastro,
    totalContratos: row.total_contratos,
    totalImoveis: row.total_imoveis,
    avatarUrl: row.avatar_url || undefined,
    bio: row.bio || undefined,
    informacoesAdicionais: row.informacoes_adicionais || undefined
  };
}

function mapCorretorToRow(corretor: Corretor): CorretorRow {
  return {
    id: corretor.id,
    empresa_id: EMPRESA_ID_PADRAO,
    nome: corretor.nome,
    creci: corretor.creci || '',
    email: corretor.email || '',
    telefone: corretor.telefone || '',
    cpf: corretor.cpf || null,
    rg: corretor.rg || null,
    data_nascimento: corretor.dataNascimento || null,
    data_admissao: corretor.dataAdmissao || null,
    cargo: corretor.cargo,
    perfil_funcao: corretor.perfilFuncao || 'geral',
    endereco: corretor.endereco || null,
    area_atuacao: corretor.areaAtuacao || null,
    chave_pix: corretor.chavePix || null,
    turno_horario: corretor.turnoHorario || null,
    comissao_padrao: corretor.comissaoPadrao ?? null,
    comissao_a_definir: Boolean(corretor.comissaoADefinir),
    status: corretor.status,
    data_cadastro: corretor.dataCadastro,
    total_contratos: corretor.totalContratos ?? 0,
    total_imoveis: corretor.totalImoveis ?? 0,
    avatar_url: corretor.avatarUrl || null,
    bio: corretor.bio || null,
    informacoes_adicionais: corretor.informacoesAdicionais || null
  };
}

function mapContratoFromRow(row: ContratoRow): ContratoLocacaoCompleto {
  const valoresRaw = (row.valores || {}) as ContratoLocacaoCompleto['valores'] & {
    imovelCep?: string;
    imovelNumero?: string;
    imovelComplemento?: string;
    obsComissao?: string;
  };
  return {
    id: row.id,
    numeroOrdem: row.numero_ordem,
    imovelId: row.imovel_id,
    imovelCep: valoresRaw.imovelCep || undefined,
    imovelEndereco: row.imovel_endereco,
    imovelNumero: valoresRaw.imovelNumero || undefined,
    imovelComplemento: valoresRaw.imovelComplemento || undefined,
    imovelBairro: row.imovel_bairro,
    imovelCidade: row.imovel_cidade,
    obsComissao: valoresRaw.obsComissao || undefined,
    fotosImovel: row.fotos_imovel || [],
    corretorResponsavel: row.corretor_responsavel,
    corretoresResponsaveis: row.corretores_responsaveis || [],
    comissoesPagas: row.comissoes_pagas || {},
    status: row.status,
    processoAtivo: row.processo_ativo,
    locador: row.locador,
    locatario: row.locatario,
    segundoLocatario: row.segundo_locatario || undefined,
    locatariosAdicionais: row.locatarios_adicionais || [],
    testemunhas: row.testemunhas || [],
    moradores: row.moradores || [],
    valores: row.valores,
    vigencia: row.vigencia,
    checklistAbertura: row.checklist_abertura,
    checklistEncerramento: row.checklist_encerramento,
    pastasDigitais: row.pastas_digitais || [],
    anexos: row.anexos || [],
    dataCriacao: row.created_at || undefined
  };
}

function mapMovimentoFromRow(row: ComissaoMovimentoRow): ComissaoMovimento {
  return {
    id: row.id,
    competencia: row.competencia,
    corretorNome: row.corretor_nome,
    tipo: row.tipo,
    descricao: row.descricao,
    valor: Number(row.valor) || 0,
    dataLancamento: row.data_lancamento || '',
    contratoNumero: row.contrato_numero || undefined,
    status: row.status || 'pendente',
    observacao: row.observacao || undefined,
    criadoEm: row.created_at || undefined
  };
}

function mapMovimentoToRow(mov: ComissaoMovimento): ComissaoMovimentoRow {
  return {
    id: mov.id,
    empresa_id: EMPRESA_ID_PADRAO,
    competencia: mov.competencia,
    corretor_nome: mov.corretorNome,
    tipo: mov.tipo,
    descricao: mov.descricao,
    valor: Number(mov.valor) || 0,
    data_lancamento: mov.dataLancamento || '',
    contrato_numero: mov.contratoNumero || null,
    status: mov.status || 'pendente',
    observacao: mov.observacao || null
  };
}

function mapFechamentoFromRow(row: ComissaoFechamentoRow): ComissaoFechamentoMensal {
  return {
    id: row.id,
    competencia: row.competencia,
    corretorNome: row.corretor_nome,
    status: row.status || 'fechado',
    incluiuEmAbertura: Boolean(row.incluiu_em_abertura),
    totalContratos: Number(row.total_contratos) || 0,
    totalCreditos: Number(row.total_creditos) || 0,
    totalDebitos: Number(row.total_debitos) || 0,
    valorLiquido: Number(row.valor_liquido) || 0,
    totalContratosQtd: Number(row.total_contratos_qtd) || 0,
    observacao: row.observacao || undefined,
    fechadoEm: row.fechado_em || undefined
  };
}

function mapFechamentoToRow(fech: ComissaoFechamentoMensal): ComissaoFechamentoRow {
  return {
    id: fech.id,
    empresa_id: EMPRESA_ID_PADRAO,
    competencia: fech.competencia,
    corretor_nome: fech.corretorNome,
    status: fech.status,
    incluiu_em_abertura: fech.incluiuEmAbertura,
    total_contratos: Number(fech.totalContratos) || 0,
    total_creditos: Number(fech.totalCreditos) || 0,
    total_debitos: Number(fech.totalDebitos) || 0,
    valor_liquido: Number(fech.valorLiquido) || 0,
    total_contratos_qtd: Number(fech.totalContratosQtd) || 0,
    observacao: fech.observacao || null,
    fechado_em: fech.fechadoEm || null
  };
}

function mapContratoToRow(contrato: ContratoLocacaoCompleto): ContratoRow {
  return {
    id: contrato.id,
    empresa_id: EMPRESA_ID_PADRAO,
    numero_ordem: contrato.numeroOrdem,
    imovel_id: contrato.imovelId,
    imovel_endereco: contrato.imovelEndereco,
    imovel_bairro: contrato.imovelBairro,
    imovel_cidade: contrato.imovelCidade,
    fotos_imovel: contrato.fotosImovel || [],
    corretor_responsavel: contrato.corretorResponsavel || contrato.corretoresResponsaveis?.[0] || '',
    corretores_responsaveis: contrato.corretoresResponsaveis || [],
    comissoes_pagas: contrato.comissoesPagas || {},
    status: contrato.status,
    processo_ativo: contrato.processoAtivo,
    locador: contrato.locador,
    locatario: contrato.locatario,
    segundo_locatario: contrato.segundoLocatario || null,
    locatarios_adicionais: contrato.locatariosAdicionais || [],
    testemunhas: contrato.testemunhas || [],
    moradores: contrato.moradores || [],
    valores: {
      ...contrato.valores,
      imovelCep: contrato.imovelCep || '',
      imovelNumero: contrato.imovelNumero || '',
      imovelComplemento: contrato.imovelComplemento || '',
      obsComissao: contrato.obsComissao || ''
    } as ContratoLocacaoCompleto['valores'],
    vigencia: contrato.vigencia,
    checklist_abertura: contrato.checklistAbertura,
    checklist_encerramento: contrato.checklistEncerramento,
    pastas_digitais: contrato.pastasDigitais || [],
    anexos: contrato.anexos || []
  };
}

function mapPastaArquivoFromRow(row: PastaArquivoContratoRow): PastaArquivoContrato {
  return {
    id: row.id,
    contratoId: row.contrato_id,
    numeroOrdem: row.numero_ordem,
    locatarioNome: row.locatario_nome,
    statusContrato: row.status_contrato,
    contratoExcluido: Boolean(row.contrato_excluido),
    pastasDigitais: row.pastas_digitais || [],
    anexos: row.anexos || []
  };
}

function mapPastaArquivoToRow(pasta: PastaArquivoContrato): PastaArquivoContratoRow {
  return {
    id: pasta.id,
    empresa_id: EMPRESA_ID_PADRAO,
    contrato_id: pasta.contratoId ?? pasta.id,
    numero_ordem: pasta.numeroOrdem,
    locatario_nome: pasta.locatarioNome,
    status_contrato: pasta.statusContrato,
    contrato_excluido: Boolean(pasta.contratoExcluido),
    pastas_digitais: pasta.pastasDigitais || [],
    anexos: pasta.anexos || []
  };
}

function mapImovelFromRow(row: ImovelRow): Imovel {
  return {
    id: row.id,
    codigo: row.codigo,
    titulo: row.titulo,
    categoria: row.categoria,
    subtipo: row.subtipo,
    finalidade: row.finalidade,
    bairro: row.bairro,
    cidade: row.cidade,
    valor: Number(row.valor),
    proprietarioId: row.proprietario_id,
    proprietarioNome: row.proprietario_nome,
    status: row.status,
    area: row.area,
    quartos: row.quartos,
    suites: row.suites,
    vagas: row.vagas,
    foto: row.foto,
    fotos: row.fotos || [],
    diasNoPatio: row.dias_no_patio,
    descricao: row.descricao,
    localizacaoChave: row.localizacao_chave,
    matricula: row.matricula,
    iptuItr: row.iptu_itr,
    aceitaFinanciamento: row.aceita_financiamento,
    taxaAdmLocacao: row.taxa_adm_locacao !== null ? Number(row.taxa_adm_locacao) : undefined
  };
}

function mapClienteFromRow(row: ClienteRow): Cliente {
  return {
    id: row.id,
    nome: row.nome,
    telefone: row.telefone,
    telefoneLimpo: row.telefone_limpo,
    cpfCnpj: row.cpf_cnpj,
    email: row.email,
    tipo: row.tipo,
    corretorResponsavel: row.corretor_responsavel,
    statusAtendimento: row.status_atendimento,
    notas: row.notas || [],
    imoveisVinculadosIds: row.imoveis_vinculados_ids || [],
    contratoAtivo: row.contrato_ativo || undefined,
    perfilBusca: row.perfil_busca || undefined
  };
}

function mapVisitaFromRow(row: VisitaRow): VisitaLead {
  return {
    id: row.id,
    clienteId: row.cliente_id,
    clienteNome: row.cliente_nome,
    clienteTelefone: row.cliente_telefone,
    imovelId: row.imovel_id,
    imovelTitulo: row.imovel_titulo,
    data: row.data,
    horario: row.horario,
    corretor: row.corretor,
    status: row.status,
    valorProposta: row.valor_proposta !== null ? Number(row.valor_proposta) : undefined,
    observacoes: row.observacoes
  };
}

export interface EstadoHomologacaoSupabase {
  empresa: DadosImobiliaria | null;
  cargos: CargoFuncao[];
  corretores: Corretor[];
  contratos: ContratoLocacaoCompleto[];
  pastasArquivo: PastaArquivoContrato[];
  imoveis: Imovel[];
  clientes: Cliente[];
  visitas: VisitaLead[];
  comissaoMovimentos: ComissaoMovimento[];
  comissaoFechamentos: ComissaoFechamentoMensal[];
}

export async function carregarDadosHomologacao(): Promise<EstadoHomologacaoSupabase | null> {
  if (!supabase) return null;

  const [
    empresaRes,
    cargosRes,
    corretoresRes,
    contratosRes,
    pastasArquivoRes,
    imoveisRes,
    clientesRes,
    visitasRes,
    movimentosRes,
    fechamentosRes
  ] = await Promise.all([
    supabase.from('empresa_config').select('*').eq('id', EMPRESA_ID_PADRAO).maybeSingle(),
    supabase.from('cargos').select('nome, perfil').eq('empresa_id', EMPRESA_ID_PADRAO).order('created_at', { ascending: true }),
    supabase.from('corretores').select('*').eq('empresa_id', EMPRESA_ID_PADRAO).order('created_at', { ascending: true }),
    supabase.from('contratos').select('*').eq('empresa_id', EMPRESA_ID_PADRAO).order('created_at', { ascending: false }),
    supabase.from('pastas_arquivo_contratos').select('*').eq('empresa_id', EMPRESA_ID_PADRAO).order('created_at', { ascending: false }),
    supabase.from('imoveis').select('*').eq('empresa_id', EMPRESA_ID_PADRAO).order('id', { ascending: false }),
    supabase.from('clientes').select('*').eq('empresa_id', EMPRESA_ID_PADRAO).order('created_at', { ascending: true }),
    supabase.from('visitas').select('*').eq('empresa_id', EMPRESA_ID_PADRAO).order('created_at', { ascending: true }),
    supabase.from('comissao_movimentos').select('*').eq('empresa_id', EMPRESA_ID_PADRAO).order('created_at', { ascending: false }),
    supabase.from('comissao_fechamentos').select('*').eq('empresa_id', EMPRESA_ID_PADRAO).order('competencia', { ascending: false })
  ]);

  const errors = [
    empresaRes.error,
    cargosRes.error,
    corretoresRes.error,
    contratosRes.error,
    pastasArquivoRes.error,
    imoveisRes.error,
    clientesRes.error,
    visitasRes.error
  ].filter(Boolean);

  if (errors.length > 0) {
    throw errors[0];
  }

  return {
    empresa: empresaRes.data ? mapEmpresaFromRow(empresaRes.data as EmpresaConfigRow) : null,
    cargos: (cargosRes.data || []).map((r) => ({ nome: r.nome, perfil: r.perfil as PerfilCargo })),
    corretores: (corretoresRes.data || []).map((r) => mapCorretorFromRow(r as CorretorRow)),
    contratos: (contratosRes.data || []).map((r) => mapContratoFromRow(r as ContratoRow)),
    pastasArquivo: (pastasArquivoRes.data || []).map((r) => mapPastaArquivoFromRow(r as PastaArquivoContratoRow)),
    imoveis: (imoveisRes.data || []).map((r) => mapImovelFromRow(r as ImovelRow)),
    clientes: (clientesRes.data || []).map((r) => mapClienteFromRow(r as ClienteRow)),
    visitas: (visitasRes.data || []).map((r) => mapVisitaFromRow(r as VisitaRow)),
    comissaoMovimentos: (movimentosRes.data || []).map((r) => mapMovimentoFromRow(r as ComissaoMovimentoRow)),
    comissaoFechamentos: (fechamentosRes.data || []).map((r) => mapFechamentoFromRow(r as ComissaoFechamentoRow))
  };
}

export async function salvarEmpresaSupabase(dados: DadosImobiliaria): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('empresa_config').upsert({
    id: EMPRESA_ID_PADRAO,
    nome_fantasia: dados.nomeFantasia,
    creci: dados.creci,
    regiao_creci: dados.regiaoCreci,
    email: dados.email,
    telefone: dados.telefone,
    site: dados.site || '',
    endereco: dados.endereco || '',
    cidade: dados.cidade,
    observacao_sede: dados.observacaoSede || '',
    updated_at: new Date().toISOString()
  });
  if (error) throw error;
}

export async function adicionarCargoSupabase(cargo: CargoFuncao): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('cargos').upsert(
    {
      empresa_id: EMPRESA_ID_PADRAO,
      nome: cargo.nome,
      perfil: cargo.perfil
    },
    { onConflict: 'empresa_id,nome' }
  );
  if (error) throw error;
}

export async function atualizarCargoPerfilSupabase(nome: string, perfil: PerfilCargo): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('cargos')
    .update({ perfil })
    .eq('empresa_id', EMPRESA_ID_PADRAO)
    .eq('nome', nome);
  if (error) throw error;
}

export async function removerCargoSupabase(nome: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('cargos')
    .delete()
    .eq('empresa_id', EMPRESA_ID_PADRAO)
    .eq('nome', nome);
  if (error) throw error;
}

export async function salvarCorretorSupabase(corretor: Corretor): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('corretores').upsert(mapCorretorToRow(corretor));
  if (error) throw error;
}

export async function excluirCorretorSupabase(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('corretores')
    .delete()
    .eq('empresa_id', EMPRESA_ID_PADRAO)
    .eq('id', id);
  if (error) throw error;
}

const filasEscrita = new Map<string, Promise<void>>();

function enfileirarEscrita(chave: string, tarefa: () => Promise<void>): Promise<void> {
  const anterior = filasEscrita.get(chave) ?? Promise.resolve();
  const proxima = anterior.catch(() => undefined).then(tarefa);
  const cleanup = proxima.finally(() => {
    if (filasEscrita.get(chave) === cleanup) {
      filasEscrita.delete(chave);
    }
  });
  filasEscrita.set(chave, cleanup);
  return proxima;
}

export async function salvarContratoSupabase(contrato: ContratoLocacaoCompleto): Promise<void> {
  if (!supabase) return;
  return enfileirarEscrita(`contrato:${contrato.id}`, async () => {
    const { error } = await supabase!.from('contratos').upsert({
      ...mapContratoToRow(contrato),
      updated_at: new Date().toISOString()
    });
    if (error) throw error;
  });
}

export async function excluirContratoSupabase(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('contratos')
    .delete()
    .eq('empresa_id', EMPRESA_ID_PADRAO)
    .eq('id', id);
  if (error) throw error;
}

export async function salvarPastaArquivoSupabase(pasta: PastaArquivoContrato): Promise<void> {
  if (!supabase) return;
  return enfileirarEscrita(`pasta:${pasta.id}`, async () => {
    const { error } = await supabase!.from('pastas_arquivo_contratos').upsert({
      ...mapPastaArquivoToRow(pasta),
      updated_at: new Date().toISOString()
    });
    if (error) throw error;
  });
}

export async function excluirPastaArquivoSupabase(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('pastas_arquivo_contratos')
    .delete()
    .eq('empresa_id', EMPRESA_ID_PADRAO)
    .eq('id', id);
  if (error) throw error;
}

export async function salvarComissaoMovimentoSupabase(movimento: ComissaoMovimento): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('comissao_movimentos').upsert({
    ...mapMovimentoToRow(movimento),
    updated_at: new Date().toISOString()
  });
  if (error) throw error;
}

export async function excluirComissaoMovimentoSupabase(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('comissao_movimentos')
    .delete()
    .eq('empresa_id', EMPRESA_ID_PADRAO)
    .eq('id', id);
  if (error) throw error;
}

export async function salvarComissaoFechamentoSupabase(fechamento: ComissaoFechamentoMensal): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('comissao_fechamentos')
    .upsert(
      {
        ...mapFechamentoToRow(fechamento),
        updated_at: new Date().toISOString()
      },
      { onConflict: 'empresa_id,competencia,corretor_nome' }
    );
  if (error) throw error;
}

export interface HistoricoCpfEncerrado {
  contratoId: string;
  numeroOrdem: string;
  imovelEndereco: string;
  imovelCidade: string;
  locatarioNome: string;
  dataSaida: string;
  obsSaida: string;
  vistoriaStatus?: string;
  notaPromissoriaStatus?: string;
}

function extrairDigitos(valor?: string): string {
  return (valor || '').replace(/\D/g, '');
}

function contratoEncerradoContemCpf(contrato: ContratoLocacaoCompleto, cpfLimpo: string): boolean {
  if (contrato.status !== 'encerrado' || cpfLimpo.length !== 11) return false;
  if (extrairDigitos(contrato.locatario?.cpf) === cpfLimpo) return true;
  if (extrairDigitos(contrato.segundoLocatario?.cpf) === cpfLimpo) return true;
  if (contrato.locatariosAdicionais?.some((loc) => extrairDigitos(loc.cpf) === cpfLimpo)) return true;
  return false;
}

export async function buscarHistoricoEncerramentoPorCpf(
  cpf: string,
  contratosLocais: ContratoLocacaoCompleto[] = []
): Promise<HistoricoCpfEncerrado[]> {
  const cpfLimpo = extrairDigitos(cpf);
  if (cpfLimpo.length !== 11) return [];

  let baseContratos: ContratoLocacaoCompleto[] = contratosLocais;

  if (supabase) {
    const { data, error } = await supabase
      .from('contratos')
      .select('*')
      .eq('empresa_id', EMPRESA_ID_PADRAO)
      .eq('status', 'encerrado')
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      const doBanco = data.map((row) => mapContratoFromRow(row as ContratoRow));
      const idsBanco = new Set(doBanco.map((c) => c.id));
      baseContratos = [...doBanco, ...contratosLocais.filter((c) => !idsBanco.has(c.id))];
    }
  }

  return baseContratos
    .filter((c) => contratoEncerradoContemCpf(c, cpfLimpo))
    .map((c) => ({
      contratoId: c.id,
      numeroOrdem: c.numeroOrdem,
      imovelEndereco: c.imovelEndereco,
      imovelCidade: c.imovelCidade,
      locatarioNome: c.locatario?.nome || '',
      dataSaida:
        c.checklistEncerramento?.dataFinalLocacao ||
        c.checklistEncerramento?.comunicacaoDataSaida ||
        c.vigencia?.fim ||
        '',
      obsSaida: (c.checklistEncerramento?.obsSaida || '').trim(),
      vistoriaStatus: c.checklistEncerramento?.vistoriaStatus,
      notaPromissoriaStatus: c.checklistEncerramento?.notaPromissoriaStatus
    }));
}

export async function obterVinculoUsuarioEmpresa(userId: string): Promise<{ nome: string; cargo: string; avatar: string } | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('empresa_usuarios')
    .select('nome, cargo')
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return {
    nome: data.nome,
    cargo: data.cargo,
    avatar: data.nome.charAt(0).toUpperCase() || 'U'
  };
}

export async function carregarDebitosCatalogoSupabase(): Promise<DebitoCatalogoItem[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('debitos_catalogo')
    .select('id, descricao')
    .eq('empresa_id', EMPRESA_ID_PADRAO)
    .order('descricao', { ascending: true });
  if (error || !Array.isArray(data)) return [];
  return data.map((row) => ({
    id: String(row.id),
    descricao: String(row.descricao)
  }));
}

export async function salvarDebitoCatalogoSupabase(item: DebitoCatalogoItem): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('debitos_catalogo').upsert({
    id: item.id,
    empresa_id: EMPRESA_ID_PADRAO,
    descricao: item.descricao.trim()
  });
  if (error) throw error;
}

export async function excluirDebitoCatalogoSupabase(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('debitos_catalogo')
    .delete()
    .eq('empresa_id', EMPRESA_ID_PADRAO)
    .eq('id', id);
  if (error) throw error;
}
