import { CargoFuncao, Corretor, PerfilCargo } from './types';

export const PERFIL_CARGO_META: Record<PerfilCargo, {
  label: string;
  descricao: string;
  badgeClass: string;
}> = {
  corretor: {
    label: 'Corretor',
    descricao: 'Habilita CRECI (opcional para estagiários), comissão e vínculo em contratos.',
    badgeClass: 'bg-red-50 text-[#B91C1C] dark:bg-red-950/50 dark:text-red-300 border-red-200 dark:border-red-900/60'
  },
  comercial: {
    label: 'Comercial',
    descricao: 'Captação de imóveis, atendimento a leads, visitas e apoio comercial.',
    badgeClass: 'bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 border-sky-200 dark:border-sky-800/60'
  },
  financeiro: {
    label: 'Financeiro',
    descricao: 'Cadastro enxuto para equipe financeira e cobrança (módulo dedicado em breve).',
    badgeClass: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
  },
  operacional: {
    label: 'Operacional',
    descricao: 'Para vistoria, atendimento, recepção e suporte administrativo.',
    badgeClass: 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
  },
  geral: {
    label: 'Geral',
    descricao: 'Utiliza apenas os dados padrão de identificação, contato e endereço.',
    badgeClass: 'bg-[#EFECE6] text-[#525866] dark:bg-[#1C212B] dark:text-slate-300 border-[#E2DFD7] dark:border-[#252B37]'
  }
};

export function inferirPerfilCargo(nomeCargo: string): PerfilCargo {
  const n = nomeCargo.toLowerCase();
  if (
    n.includes('financ') ||
    n.includes('contab') ||
    n.includes('contáb') ||
    n.includes('cobran') ||
    n.includes('fatur') ||
    n.includes('tesour')
  ) {
    return 'financeiro';
  }
  if (
    n.includes('corretor') ||
    n.includes('corretag') ||
    n.includes('diretor') ||
    n.includes('avaliador') ||
    n.includes('gerente de contratos') ||
    n.includes('estagi')
  ) {
    return 'corretor';
  }
  if (
    n.includes('comercial') ||
    n.includes('captador') ||
    n.includes('lead') ||
    n.includes('venda') ||
    n.includes('negocia')
  ) {
    return 'comercial';
  }
  if (
    n.includes('vistori') ||
    n.includes('assistente') ||
    n.includes('recep') ||
    n.includes('atend') ||
    n.includes('admin') ||
    n.includes('operac') ||
    n.includes('secret')
  ) {
    return 'operacional';
  }
  return 'geral';
}

export const DEFAULT_CARGOS_DETALHADOS: CargoFuncao[] = [
  { nome: "Responsável Técnico & Diretor", perfil: "corretor" },
  { nome: "Corretor de Imóveis", perfil: "corretor" },
  { nome: "Corretora Especialista em Locação", perfil: "corretor" },
  { nome: "Estagiário(a) de Corretagem", perfil: "corretor" },
  { nome: "Coordenador Comercial", perfil: "comercial" },
  { nome: "Corretor Comercial & Rural", perfil: "corretor" },
  { nome: "Avaliador Perito Imobiliário", perfil: "corretor" },
  { nome: "Auxiliar Financeiro", perfil: "financeiro" },
  { nome: "Vistoriador(a) de Imóveis", perfil: "operacional" },
  { nome: "Assistente Administrativo / Recepção", perfil: "operacional" }
];

export const DEFAULT_CARGOS: string[] = DEFAULT_CARGOS_DETALHADOS.map(c => c.nome);

export function normalizarCargos(raw: unknown): CargoFuncao[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_CARGOS_DETALHADOS;
  }
  const resultado: CargoFuncao[] = [];
  const vistos = new Set<string>();

  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      const nome = item.trim();
      const key = nome.toLowerCase();
      if (!vistos.has(key)) {
        vistos.add(key);
        resultado.push({ nome, perfil: inferirPerfilCargo(nome) });
      }
    } else if (item && typeof item === 'object' && 'nome' in item && typeof (item as CargoFuncao).nome === 'string') {
      const obj = item as CargoFuncao;
      const nome = obj.nome.trim();
      if (!nome) continue;
      const key = nome.toLowerCase();
      if (!vistos.has(key)) {
        vistos.add(key);
        const perfilValido: PerfilCargo =
          obj.perfil === 'corretor' || obj.perfil === 'comercial' || obj.perfil === 'financeiro' || obj.perfil === 'operacional' || obj.perfil === 'geral'
            ? obj.perfil
            : inferirPerfilCargo(nome);
        resultado.push({ nome, perfil: perfilValido });
      }
    }
  }

  return resultado.length > 0 ? resultado : DEFAULT_CARGOS_DETALHADOS;
}

export function carregarCargosDoStorage(): CargoFuncao[] {
  const salvos = localStorage.getItem('rpsec_imobi_cargos');
  if (!salvos) return DEFAULT_CARGOS_DETALHADOS;
  try {
    return normalizarCargos(JSON.parse(salvos));
  } catch (e) {
    console.error('Falha ao restaurar cargos:', e);
    return DEFAULT_CARGOS_DETALHADOS;
  }
}

export function obterPerfilDoMembro(membro: Corretor, cargosLista?: CargoFuncao[]): PerfilCargo {
  if (membro.perfilFuncao) return membro.perfilFuncao;
  const lista = cargosLista && cargosLista.length > 0 ? cargosLista : carregarCargosDoStorage();
  const encontrado = lista.find(c => c.nome.toLowerCase() === (membro.cargo || '').toLowerCase());
  return encontrado ? encontrado.perfil : inferirPerfilCargo(membro.cargo || '');
}

export function isMembroElegivelContrato(membro: Corretor, cargosLista?: CargoFuncao[]): boolean {
  if (membro.status !== 'ativo') return false;
  const perfil = obterPerfilDoMembro(membro, cargosLista);
  return perfil === 'corretor' || Boolean(membro.creci && membro.creci.trim());
}

export const INITIAL_CORRETORES: Corretor[] = [
  {
    id: "cor_1",
    nome: "Manoel Jerônimo",
    creci: "278536-F",
    email: "manoel.jeronimo@imobiliariajeronimo.com.br",
    telefone: "(19) 99303-0194",
    cpf: "142.890.318-44",
    cargo: "Responsável Técnico & Diretor",
    perfilFuncao: "corretor",
    comissaoPadrao: 100,
    comissaoADefinir: false,
    status: "ativo",
    dataCadastro: "10/01/2020",
    totalContratos: 14,
    totalImoveis: 28,
    bio: "Mais de 15 anos de atuação no mercado imobiliário regional de Mococa e Vale do Rio Pardo."
  },
  {
    id: "cor_2",
    nome: "Carla Mendes",
    creci: "215432-F",
    email: "carla.mendes@imobiliariajeronimo.com.br",
    telefone: "(19) 98877-3344",
    cpf: "289.441.788-12",
    cargo: "Corretora Especialista em Locação",
    perfilFuncao: "corretor",
    comissaoPadrao: 50,
    comissaoADefinir: true,
    status: "ativo",
    dataCadastro: "15/03/2023",
    totalContratos: 8,
    totalImoveis: 16,
    bio: "Focada em atendimento humanizado, triagem ágil de cadastros e vistorias digitais detalhadas."
  },
  {
    id: "cor_3",
    nome: "Rodrigo Toledo",
    creci: "248910-F",
    email: "rodrigo.toledo@imobiliariajeronimo.com.br",
    telefone: "(19) 99123-5566",
    cpf: "355.672.908-51",
    cargo: "Corretor Comercial & Rural",
    perfilFuncao: "corretor",
    comissaoPadrao: 50,
    comissaoADefinir: true,
    status: "ativo",
    dataCadastro: "05/08/2024",
    totalContratos: 5,
    totalImoveis: 12,
    bio: "Especialista em contratos comerciais e propriedades rurais com ampla carteira de investidores."
  },
  {
    id: "cor_nino",
    nome: "Nino",
    creci: "",
    email: "",
    telefone: "",
    cargo: "Corretor de Imóveis",
    perfilFuncao: "corretor",
    comissaoPadrao: 40,
    comissaoADefinir: false,
    status: "ativo",
    dataCadastro: "01/01/2025",
    totalContratos: 0,
    totalImoveis: 0,
    bio: "Regra de locação: 40% do 1º aluguel após desconto de 5% (inclusive em aluguéis compostos)."
  },
  {
    id: "cor_cristina",
    nome: "Cristina",
    creci: "",
    email: "",
    telefone: "",
    cargo: "Corretora Especialista em Locação",
    perfilFuncao: "corretor",
    comissaoPadrao: 50,
    comissaoADefinir: false,
    status: "ativo",
    dataCadastro: "01/01/2025",
    totalContratos: 0,
    totalImoveis: 0,
    bio: "Regra de locação: 50% (dividido ao meio) após desconto de 5% (inclusive em aluguéis compostos)."
  }
];
