-- Migração 20261207001811: Separa perfil único 'comercial' além de 'corretor', 'financeiro', 'operacional' e 'geral'
alter table public.cargos drop constraint if exists cargos_perfil_check;
alter table public.cargos add constraint cargos_perfil_check
  check (perfil in ('corretor', 'comercial', 'financeiro', 'operacional', 'geral'));

alter table public.corretores drop constraint if exists corretores_perfil_funcao_check;
alter table public.corretores add constraint corretores_perfil_funcao_check
  check (perfil_funcao in ('corretor', 'comercial', 'financeiro', 'operacional', 'geral'));

update public.cargos
set perfil = 'comercial'
where empresa_id = 'principal' and nome = 'Coordenador Comercial';
