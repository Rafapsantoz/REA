-- Migração 0003: Índices nas FKs de visitas (cliente_id, imovel_id)
create index if not exists visitas_cliente_id_idx on public.visitas (cliente_id);
create index if not exists visitas_imovel_id_idx on public.visitas (imovel_id);
