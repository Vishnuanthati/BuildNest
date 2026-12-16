begin;

alter table public.projects
  add column if not exists studio_config jsonb,
  add column if not exists interior_config jsonb,
  add column if not exists budget_estimate jsonb,
  add column if not exists timeline_estimate jsonb,
  add column if not exists updated_at timestamptz not null default now();

commit;
