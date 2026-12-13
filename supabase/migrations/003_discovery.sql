begin;
alter table public.properties drop constraint properties_kind_check;
alter table public.properties add check (kind in ('plot','villa','apartment','office','shop'));
alter table public.enquiries add column contact text, add column consent_at timestamptz;
create table public.business_staff (
 user_id uuid primary key references public.profiles,
 role text not null check(role in ('agent','finance'))
);
alter table public.business_staff enable row level security;
create policy staff_view on public.business_staff for select using(user_id=auth.uid() or public.is_admin());
create policy staff_admin on public.business_staff for all using(public.is_admin()) with check(public.is_admin());
create table public.sales_cases (
 id uuid primary key default gen_random_uuid(),
 buyer_id uuid not null references public.profiles,
 property_id uuid not null references public.properties,
 agent_id uuid references public.business_staff(user_id),
 stage text not null default 'New' check(stage in ('New','Contacted','Visit scheduled','Visit completed','Booked','Agreement','Loan','Handover')),
 follow_up date, notes text not null default '', first_response timestamptz,
 created_at timestamptz not null default now(), unique(buyer_id,property_id)
);
alter table public.sales_cases enable row level security;
create policy case_read on public.sales_cases for select using(public.is_admin() or public.assigned(property_id) or agent_id=auth.uid() or exists(select 1 from public.business_staff where user_id=auth.uid() and role='finance'));
create function public.capture_enquiry() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into sales_cases(buyer_id,property_id) values(new.buyer_id,new.property_id) on conflict do nothing;
 return new;
end;
$$;
create trigger capture_enquiry after insert on public.enquiries for each row execute function public.capture_enquiry();
insert into public.sales_cases(buyer_id,property_id,created_at) select buyer_id,property_id,min(created_at) from public.enquiries group by buyer_id,property_id;
create function public.update_case(case_id uuid,new_stage text,next_date date,note text) returns void language plpgsql security definer set search_path=public as $$
begin
 update sales_cases set stage=new_stage, follow_up=next_date, notes=left(note,4000),
 first_response=case when new_stage<>'New' then coalesce(first_response,now()) else first_response end
 where id=case_id and (is_admin() or assigned(property_id) or agent_id=auth.uid());
 if not found then raise exception 'Case unavailable'; end if;
end;
$$;
create policy assign_case on public.sales_cases for update using(public.is_admin()) with check(public.is_admin());
create table public.instalments (
 id uuid primary key default gen_random_uuid(), case_id uuid not null references public.sales_cases,
 amount numeric not null check(amount>0), due_date date not null, receipt text, paid_at date
);
alter table public.instalments enable row level security;
create policy finance_access on public.instalments for all using(public.is_admin() or exists(select 1 from public.business_staff where user_id=auth.uid() and role='finance')) with check(public.is_admin() or exists(select 1 from public.business_staff where user_id=auth.uid() and role='finance'));
commit;
