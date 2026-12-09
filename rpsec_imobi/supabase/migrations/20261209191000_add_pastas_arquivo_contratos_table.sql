create table if not exists public.pastas_arquivo_contratos (
  id text primary key,
  empresa_id text not null default 'principal' references public.empresa_config(id) on delete cascade,
  contrato_id text,
  numero_ordem text not null default '',
  locatario_nome text not null default '',
  status_contrato text not null default 'pendente' check (status_contrato in ('pendente', 'ativo', 'encerrado')),
  contrato_excluido boolean not null default false,
  pastas_digitais jsonb not null default '[]'::jsonb,
  anexos jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.pastas_arquivo_contratos enable row level security;

drop policy if exists "Membros acessam pastas_arquivo_contratos" on public.pastas_arquivo_contratos;
create policy "Membros acessam pastas_arquivo_contratos"
  on public.pastas_arquivo_contratos
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.empresa_usuarios eu
      where eu.empresa_id = pastas_arquivo_contratos.empresa_id
        and eu.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.empresa_usuarios eu
      where eu.empresa_id = pastas_arquivo_contratos.empresa_id
        and eu.user_id = (select auth.uid())
    )
  );

insert into public.pastas_arquivo_contratos (
  id,
  empresa_id,
  contrato_id,
  numero_ordem,
  locatario_nome,
  status_contrato,
  contrato_excluido,
  pastas_digitais,
  anexos,
  created_at,
  updated_at
)
select
  c.id,
  c.empresa_id,
  c.id,
  c.numero_ordem,
  coalesce(c.locatario->>'nome', ''),
  c.status,
  false,
  coalesce(c.pastas_digitais, '[]'::jsonb),
  coalesce(c.anexos, '[]'::jsonb),
  c.created_at,
  c.updated_at
from public.contratos c
where coalesce((c.checklist_abertura->>'pastaArquivoCriada')::boolean, false) = true
   or jsonb_array_length(coalesce(c.pastas_digitais, '[]'::jsonb)) > 0
   or jsonb_array_length(coalesce(c.anexos, '[]'::jsonb)) > 0
on conflict (id) do nothing;
