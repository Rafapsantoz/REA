-- =============================================================================
-- Migração 20261206214052: Políticas RLS isoladas por empresa_usuarios
-- =============================================================================

alter table public.empresa_config enable row level security;
alter table public.empresa_usuarios enable row level security;
alter table public.cargos enable row level security;
alter table public.corretores enable row level security;
alter table public.contratos enable row level security;
alter table public.imoveis enable row level security;
alter table public.clientes enable row level security;
alter table public.visitas enable row level security;

create policy "Usuario ve proprio vinculo"
  on public.empresa_usuarios
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Membros acessam empresa_config"
  on public.empresa_config
  for all
  to authenticated
  using (
    exists (
      select 1 from public.empresa_usuarios eu
      where eu.empresa_id = empresa_config.id
        and eu.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.empresa_usuarios eu
      where eu.empresa_id = empresa_config.id
        and eu.user_id = (select auth.uid())
    )
  );

create policy "Membros acessam cargos"
  on public.cargos
  for all
  to authenticated
  using (
    exists (
      select 1 from public.empresa_usuarios eu
      where eu.empresa_id = cargos.empresa_id
        and eu.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.empresa_usuarios eu
      where eu.empresa_id = cargos.empresa_id
        and eu.user_id = (select auth.uid())
    )
  );

create policy "Membros acessam corretores"
  on public.corretores
  for all
  to authenticated
  using (
    exists (
      select 1 from public.empresa_usuarios eu
      where eu.empresa_id = corretores.empresa_id
        and eu.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.empresa_usuarios eu
      where eu.empresa_id = corretores.empresa_id
        and eu.user_id = (select auth.uid())
    )
  );

create policy "Membros acessam contratos"
  on public.contratos
  for all
  to authenticated
  using (
    exists (
      select 1 from public.empresa_usuarios eu
      where eu.empresa_id = contratos.empresa_id
        and eu.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.empresa_usuarios eu
      where eu.empresa_id = contratos.empresa_id
        and eu.user_id = (select auth.uid())
    )
  );

create policy "Membros acessam imoveis"
  on public.imoveis
  for all
  to authenticated
  using (
    exists (
      select 1 from public.empresa_usuarios eu
      where eu.empresa_id = imoveis.empresa_id
        and eu.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.empresa_usuarios eu
      where eu.empresa_id = imoveis.empresa_id
        and eu.user_id = (select auth.uid())
    )
  );

create policy "Membros acessam clientes"
  on public.clientes
  for all
  to authenticated
  using (
    exists (
      select 1 from public.empresa_usuarios eu
      where eu.empresa_id = clientes.empresa_id
        and eu.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.empresa_usuarios eu
      where eu.empresa_id = clientes.empresa_id
        and eu.user_id = (select auth.uid())
    )
  );

create policy "Membros acessam visitas"
  on public.visitas
  for all
  to authenticated
  using (
    exists (
      select 1 from public.empresa_usuarios eu
      where eu.empresa_id = visitas.empresa_id
        and eu.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.empresa_usuarios eu
      where eu.empresa_id = visitas.empresa_id
        and eu.user_id = (select auth.uid())
    )
  );
