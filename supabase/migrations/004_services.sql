begin;
create table public.service_partners (
 id uuid primary key default gen_random_uuid(), name text not null, service text not null check(service in ('Home loans','Interiors','Document support')),
 website text not null check(website like 'https://%'), approved boolean not null default false
);
alter table public.service_partners enable row level security;
create policy provider_directory on public.service_partners for select using(approved or public.is_admin());
create policy provider_admin on public.service_partners for all using(public.is_admin()) with check(public.is_admin());
create table public.leases (
 id uuid primary key default gen_random_uuid(),property_id uuid not null references public.properties,tenant_id uuid not null references public.profiles,
 monthly_rent numeric not null check(monthly_rent>=0), renewal_date date not null
);
alter table public.leases enable row level security;
create policy lease_view on public.leases for select using(public.is_admin() or tenant_id=auth.uid() or public.assigned(property_id));
create policy lease_manage on public.leases for all using(public.is_admin() or public.assigned(property_id)) with check(public.is_admin() or public.assigned(property_id));
create table public.maintenance_requests (
 id uuid primary key default gen_random_uuid(),lease_id uuid not null references public.leases, description text not null check(length(description) between 1 and 2000),
 status text not null default 'Open' check(status in ('Open','In progress','Resolved')),created_at timestamptz not null default now()
);
alter table public.maintenance_requests enable row level security;
create policy maintenance_view on public.maintenance_requests for select using(exists(select 1 from public.leases where id=lease_id));
create policy maintenance_submit on public.maintenance_requests for insert with check(status='Open' and exists(select 1 from public.leases where id=lease_id and tenant_id=auth.uid()));
create policy maintenance_manage on public.maintenance_requests for update using(exists(select 1 from public.leases where id=lease_id and (public.assigned(property_id) or public.is_admin()))) with check(exists(select 1 from public.leases where id=lease_id and (public.assigned(property_id) or public.is_admin())));
create table public.listing_evidence (
 property_id uuid references public.properties on delete cascade, check_name text check(check_name in ('Listing authority','Location','Price')),
 source text not null check(source like 'https://%'), reviewed_on date not null, primary key(property_id,check_name)
);
alter table public.listing_evidence enable row level security;
create policy evidence_public on public.listing_evidence for select using(exists(select 1 from public.properties p where p.id=property_id and p.publication='published'));
create policy evidence_manage on public.listing_evidence for all using(public.is_admin()) with check(public.is_admin());
create policy agent_contact on public.enquiries for select using(exists(select 1 from public.sales_cases c where c.property_id=enquiries.property_id and c.buyer_id=enquiries.buyer_id and c.agent_id=auth.uid()));
create function public.my_booking_progress() returns table(property_id uuid,stage text) language sql stable security definer set search_path=public as $$ select c.property_id,c.stage from sales_cases c where c.buyer_id=auth.uid() $$;
commit;
