alter table public.contratos
  add column if not exists pastas_digitais jsonb not null default '[]'::jsonb;
