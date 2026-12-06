-- =============================================================================
-- Migração 20261206214036: Tabelas principais RPsec Imobi (Homologação)
-- =============================================================================

create table if not exists public.empresa_config (
  id text primary key default 'principal',
  nome_fantasia text not null,
  creci text not null,
  regiao_creci text not null default '2ª Região / SP',
  email text not null,
  telefone text not null,
  site text not null default '',
  endereco text not null default '',
  cidade text not null,
  observacao_sede text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.empresa_usuarios (
  user_id uuid primary key references auth.users(id) on delete cascade,
  empresa_id text not null default 'principal' references public.empresa_config(id) on delete cascade,
  nome text not null,
  cargo text not null default 'Corretor',
  created_at timestamptz not null default now()
);

create index if not exists empresa_usuarios_empresa_id_user_id_idx
  on public.empresa_usuarios (empresa_id, user_id);

create table if not exists public.cargos (
  id uuid primary key default gen_random_uuid(),
  empresa_id text not null default 'principal' references public.empresa_config(id) on delete cascade,
  nome text not null,
  perfil text not null default 'geral' check (perfil in ('corretor', 'financeiro', 'operacional', 'geral')),
  created_at timestamptz not null default now(),
  unique (empresa_id, nome)
);

create index if not exists cargos_empresa_id_idx
  on public.cargos (empresa_id);

create table if not exists public.corretores (
  id text primary key,
  empresa_id text not null default 'principal' references public.empresa_config(id) on delete cascade,
  nome text not null,
  creci text not null default '',
  email text not null default '',
  telefone text not null default '',
  cpf text,
  rg text,
  data_nascimento text,
  data_admissao text,
  cargo text not null,
  perfil_funcao text not null default 'geral' check (perfil_funcao in ('corretor', 'financeiro', 'operacional', 'geral')),
  endereco jsonb,
  area_atuacao text,
  chave_pix text,
  turno_horario text,
  comissao_padrao numeric(5,2),
  comissao_a_definir boolean not null default true,
  status text not null check (status in ('ativo', 'inativo')),
  data_cadastro text not null,
  total_contratos integer not null default 0,
  total_imoveis integer not null default 0,
  avatar_url text,
  bio text,
  informacoes_adicionais text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists corretores_empresa_id_status_idx
  on public.corretores (empresa_id, status);

create table if not exists public.contratos (
  id text primary key,
  empresa_id text not null default 'principal' references public.empresa_config(id) on delete cascade,
  numero_ordem text not null,
  imovel_id integer not null default 0,
  imovel_endereco text not null default '',
  imovel_bairro text not null default '',
  imovel_cidade text not null default '',
  fotos_imovel jsonb not null default '[]'::jsonb,
  corretor_responsavel text not null default '',
  corretores_responsaveis jsonb not null default '[]'::jsonb,
  comissoes_pagas jsonb not null default '{}'::jsonb,
  status text not null check (status in ('pendente', 'ativo', 'encerrado')),
  processo_ativo text not null check (processo_ativo in ('abertura', 'encerramento')),
  locador jsonb not null,
  locatario jsonb not null,
  segundo_locatario jsonb,
  locatarios_adicionais jsonb not null default '[]'::jsonb,
  testemunhas jsonb not null default '[]'::jsonb,
  moradores jsonb not null default '[]'::jsonb,
  valores jsonb not null,
  vigencia jsonb not null,
  checklist_abertura jsonb not null,
  checklist_encerramento jsonb not null,
  anexos jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (empresa_id, numero_ordem)
);

create index if not exists contratos_empresa_id_status_idx
  on public.contratos (empresa_id, status);

create table if not exists public.imoveis (
  id bigint primary key,
  empresa_id text not null default 'principal' references public.empresa_config(id) on delete cascade,
  codigo text not null,
  titulo text not null,
  categoria text not null check (categoria in ('residencial', 'comercial', 'rural', 'terreno')),
  subtipo text not null,
  finalidade text not null check (finalidade in ('venda', 'locacao')),
  bairro text not null,
  cidade text not null,
  valor numeric(14,2) not null,
  proprietario_id text not null,
  proprietario_nome text not null,
  status text not null check (status in ('disponivel', 'reservado', 'vendido', 'alugado')),
  area text not null,
  quartos integer not null default 0,
  suites integer not null default 0,
  vagas integer not null default 0,
  foto text not null default '',
  fotos jsonb not null default '[]'::jsonb,
  dias_no_patio integer not null default 0,
  descricao text not null default '',
  localizacao_chave text not null default '',
  matricula text not null default '',
  iptu_itr text not null default '',
  aceita_financiamento boolean not null default false,
  taxa_adm_locacao numeric(5,2),
  created_at timestamptz not null default now()
);

create index if not exists imoveis_empresa_id_idx
  on public.imoveis (empresa_id);

create table if not exists public.clientes (
  id text primary key,
  empresa_id text not null default 'principal' references public.empresa_config(id) on delete cascade,
  nome text not null,
  telefone text not null default '',
  telefone_limpo text not null default '',
  cpf_cnpj text not null default '',
  email text not null default '',
  tipo text not null check (tipo in ('comprador', 'proprietario', 'locatario', 'investidor')),
  corretor_responsavel text not null default '',
  status_atendimento text not null check (status_atendimento in ('novo', 'em_negociacao', 'visita_agendada', 'ativo', 'inativo')),
  notas jsonb not null default '[]'::jsonb,
  imoveis_vinculados_ids jsonb not null default '[]'::jsonb,
  contrato_ativo jsonb,
  perfil_busca jsonb,
  created_at timestamptz not null default now()
);

create index if not exists clientes_empresa_id_idx
  on public.clientes (empresa_id);

create table if not exists public.visitas (
  id text primary key,
  empresa_id text not null default 'principal' references public.empresa_config(id) on delete cascade,
  cliente_id text not null references public.clientes(id) on delete cascade,
  cliente_nome text not null,
  cliente_telefone text not null default '',
  imovel_id bigint not null references public.imoveis(id) on delete cascade,
  imovel_titulo text not null,
  data text not null,
  horario text not null,
  corretor text not null,
  status text not null check (status in ('agendada', 'realizada', 'proposta_enviada', 'cancelada')),
  valor_proposta numeric(14,2),
  observacoes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists visitas_empresa_id_idx
  on public.visitas (empresa_id);
