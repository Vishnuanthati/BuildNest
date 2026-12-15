begin;

create table if not exists public.design_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null,
  brief jsonb not null,
  plan jsonb not null,
  versions jsonb not null default '[]',
  estimate jsonb not null,
  timeline jsonb not null,
  expansion jsonb,
  finalized boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.design_projects enable row level security;

create policy design_projects_owner
  on public.design_projects
  for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create table if not exists public.property_comparisons (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null default 'Active Comparison',
  category text not null check (category in ('plot', 'villa')),
  property_ids jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.property_comparisons enable row level security;

create policy property_comparisons_owner
  on public.property_comparisons
  for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

commit;
