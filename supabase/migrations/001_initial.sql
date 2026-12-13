begin;
create extension if not exists postgis with schema extensions;
create table public.profiles(id uuid primary key references auth.users on delete cascade, display_name text not null default '', is_admin boolean not null default false);
create function public.new_profile() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into profiles(id,display_name) values(new.id,coalesce(new.raw_user_meta_data->>'name','')); return new; end $$;
create trigger on_user_created after insert on auth.users for each row execute function public.new_profile();
create function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from profiles where id=auth.uid() and is_admin) $$;
create table public.properties(id uuid primary key default gen_random_uuid(), name text not null, district text not null, locality text not null, state text not null default 'Telangana' check(state='Telangana'), kind text not null check(kind in ('plot','villa')), status text not null default 'Available' check(status in ('Available','Reserved','Sold')), publication text not null default 'draft' check(publication in ('draft','submitted','published','rejected')), price numeric not null check(price>=0), area numeric not null check(area>0), details jsonb not null default '{}', sample boolean not null default false, created_at timestamptz not null default now());
create table public.seller_applications(id uuid primary key default gen_random_uuid(), applicant_id uuid not null references profiles, property_id uuid references properties, property_description text not null, document_path text, status text not null default 'pending' check(status in ('pending','approved','rejected')), created_at timestamptz not null default now());
create table public.assignments(property_id uuid references properties on delete cascade, seller_id uuid references profiles on delete cascade, active boolean not null default true, application_id uuid references seller_applications, primary key(property_id,seller_id));
create function public.assigned(pid uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from assignments where property_id=pid and seller_id=auth.uid() and active) $$;
create table public.projects(id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references profiles, name text not null, site jsonb not null, design jsonb not null, result jsonb not null, rule_version text not null, schedule jsonb, created_at timestamptz not null default now());
create table public.favorites(owner_id uuid not null default auth.uid() references profiles, property_id uuid references properties, primary key(owner_id,property_id));
create table public.visits(id uuid primary key default gen_random_uuid(), buyer_id uuid not null default auth.uid() references profiles, property_id uuid not null references properties, requested_date date not null, message text not null default '', shared_concept jsonb, status text not null default 'requested' check(status in ('requested','confirmed','reschedule','declined')), seller_reply text not null default '', created_at timestamptz not null default now());
create table public.enquiries(id uuid primary key default gen_random_uuid(), buyer_id uuid not null default auth.uid() references profiles, property_id uuid not null references properties, message text not null, reply text not null default '', created_at timestamptz not null default now());
create table public.reports(id uuid primary key default gen_random_uuid(), reporter_id uuid not null default auth.uid() references profiles, property_id uuid references properties, reason text not null, status text not null default 'open' check(status in ('open','resolved')));
create table public.audit_log(id bigint generated always as identity primary key, actor_id uuid, action text not null, entity text not null, entity_id text, before_data jsonb, after_data jsonb, created_at timestamptz not null default now());
create table public.rule_packs(id uuid primary key default gen_random_uuid(), version text unique not null, effective_date date not null, source_url text not null check(source_url like 'https://%'), clause text not null, applicability jsonb not null, exceptions jsonb not null, rules jsonb not null, amendment_review text not null, published boolean not null default false, created_at timestamptz not null default now());
create table public.planning_areas(id uuid primary key default gen_random_uuid(), name text not null, local_body text not null, authority text not null, master_plan text not null, source_url text not null, verified boolean not null default false, rule_pack_id uuid references rule_packs, boundary extensions.geometry(MultiPolygon,4326));
create table public.parcels(id uuid primary key default gen_random_uuid(), survey_number text not null, area_id uuid references planning_areas, zone text not null, zoning_source text not null, restriction_source text not null, restrictions_verified boolean not null default false, boundary extensions.geometry(Polygon,4326));
create index parcels_geometry on parcels using gist(boundary);
create index areas_geometry on planning_areas using gist(boundary);
create function public.parcel_candidates(lon double precision,lat double precision) returns setof public.parcels language sql stable security invoker set search_path=public,extensions as $$ select p.* from parcels p join planning_areas a on a.id=p.area_id where a.verified and st_covers(p.boundary,st_setsrid(st_makepoint(lon,lat),4326)) $$;
create function public.audit_change() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into audit_log(actor_id,action,entity,entity_id,before_data,after_data) values(auth.uid(),TG_OP,TG_TABLE_NAME,coalesce(to_jsonb(new)->>'id',to_jsonb(old)->>'id',to_jsonb(new)->>'property_id',to_jsonb(old)->>'property_id'),case when TG_OP='INSERT' then null else to_jsonb(old) end,case when TG_OP='DELETE' then null else to_jsonb(new) end); return coalesce(new,old); end $$;
create trigger audit_assignments after insert or update or delete on assignments for each row execute function audit_change();
create trigger audit_applications after insert or update or delete on seller_applications for each row execute function audit_change();
create trigger audit_properties after insert or update or delete on properties for each row execute function audit_change();
create trigger audit_rules after insert or update or delete on rule_packs for each row execute function audit_change();
create trigger audit_profiles after update on profiles for each row execute function audit_change();
create trigger audit_coverage after insert or update or delete on planning_areas for each row execute function audit_change();
create trigger audit_parcels after insert or update or delete on parcels for each row execute function audit_change();
create function public.guard_property() returns trigger
language plpgsql set search_path=public as $$
begin
  if not is_admin() then
    if new.publication in ('published', 'rejected')
       and new.publication is distinct from old.publication then
      raise exception 'Only administrators make publication decisions';
    end if;

    if new.publication = 'published' and
       (new.name, new.details, new.price, new.area, new.district, new.locality, new.kind)
       is distinct from
       (old.name, old.details, old.price, old.area, old.district, old.locality, old.kind) then
      new.publication := 'submitted';
    end if;

    if new.sample is distinct from old.sample then
      raise exception 'Sample flag requires admin';
    end if;
  end if;
  return new;
end;
$$;
create trigger property_guard before update on properties for each row execute function guard_property();
create function public.guard_response() returns trigger
language plpgsql set search_path=public as $$
begin
  if (new.buyer_id, new.property_id, new.message)
     is distinct from (old.buyer_id, old.property_id, old.message) then
    raise exception 'Request identity is immutable';
  end if;

  if tg_table_name = 'visits' then
    if (new.shared_concept, new.requested_date)
       is distinct from (old.shared_concept, old.requested_date) then
      raise exception 'Buyer content is immutable';
    end if;
  end if;
  return new;
end;
$$;
create trigger visit_guard before update on visits for each row execute function guard_response();
create trigger enquiry_guard before update on enquiries for each row execute function guard_response();
alter table profiles enable row level security;
create policy profile_read on profiles for select using(id=auth.uid() or is_admin());
-- No client UPDATE on profiles: signup metadata can never grant admin access.
alter table properties enable row level security;
create policy property_read on properties for select using(publication='published' or assigned(id) or is_admin());
create policy property_create on properties for insert with check(is_admin());
create policy property_update on properties for update using(assigned(id) or is_admin()) with check(assigned(id) or is_admin());
alter table seller_applications enable row level security;
create policy application_read on seller_applications for select using(applicant_id=auth.uid() or is_admin());
create policy application_create on seller_applications for insert with check(applicant_id=auth.uid() and status='pending' and (document_path is null or split_part(document_path,'/',1)=auth.uid()::text));
create policy application_admin on seller_applications for update using(is_admin()) with check(is_admin());
alter table assignments enable row level security;
create policy assignment_read on assignments for select using(seller_id=auth.uid() or is_admin());
create policy assignment_admin on assignments for all using(is_admin()) with check(is_admin());
alter table projects enable row level security;
create policy projects_owner on projects for all using(owner_id=auth.uid()) with check(owner_id=auth.uid());
alter table favorites enable row level security;
create policy favorites_owner on favorites for all using(owner_id=auth.uid()) with check(owner_id=auth.uid());
alter table visits enable row level security;
create policy visits_read on visits for select using(buyer_id=auth.uid() or assigned(property_id) or is_admin());
create policy visits_create on visits for insert with check(buyer_id=auth.uid() and status='requested' and seller_reply='' and exists(select 1 from properties where id=property_id and publication='published' and status='Available'));
create policy visits_respond on visits for update using(assigned(property_id)) with check(assigned(property_id));
alter table enquiries enable row level security;
create policy enquiries_read on enquiries for select using(buyer_id=auth.uid() or assigned(property_id) or is_admin());
create policy enquiries_create on enquiries for insert with check(buyer_id=auth.uid() and reply='' and exists(select 1 from properties where id=property_id and publication='published'));
create policy enquiries_respond on enquiries for update using(assigned(property_id)) with check(assigned(property_id));
alter table reports enable row level security;
create policy report_create on reports for insert with check(reporter_id=auth.uid() and status='open');
create policy report_read on reports for select using(reporter_id=auth.uid() or is_admin());
create policy report_admin on reports for update using(is_admin()) with check(is_admin());
alter table audit_log enable row level security;
create policy audit_read on audit_log for select using(is_admin());
alter table rule_packs enable row level security;
create policy rule_read on rule_packs for select using(published or is_admin());
create policy rule_admin on rule_packs for all using(is_admin()) with check(is_admin());
alter table planning_areas enable row level security;
create policy area_read on planning_areas for select using(verified or is_admin());
create policy area_admin on planning_areas for all using(is_admin()) with check(is_admin());
alter table parcels enable row level security;
create policy parcel_read on parcels for select using(exists(select 1 from planning_areas where id=area_id and verified) or is_admin());
create policy parcel_admin on parcels for all using(is_admin()) with check(is_admin());
create function public.approve_seller(application uuid, target_property uuid) returns void language plpgsql security definer set search_path=public as $$ declare applicant uuid; begin if not is_admin() then raise exception 'Admin required'; end if; select applicant_id into applicant from seller_applications where id=application and status='pending' for update; if applicant is null then raise exception 'Pending application required'; end if; update seller_applications set status='approved',property_id=target_property where id=application; insert into assignments(property_id,seller_id,application_id) values(target_property,applicant,application) on conflict(property_id,seller_id) do update set active=true,application_id=application; end $$;
revoke all on function public.approve_seller(uuid,uuid) from public;
grant execute on function public.approve_seller(uuid,uuid) to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('private-documents','private-documents',false,10485760,array['application/pdf','image/png','image/jpeg']) on conflict(id) do nothing;
create policy document_upload on storage.objects for insert to authenticated with check(bucket_id='private-documents' and (storage.foldername(name))[1]=auth.uid()::text);
create policy document_read on storage.objects for select to authenticated using(bucket_id='private-documents' and ((storage.foldername(name))[1]=auth.uid()::text or (public.is_admin() and exists(select 1 from public.seller_applications where document_path=name))));
create policy document_delete on storage.objects for delete to authenticated using(bucket_id='private-documents' and (storage.foldername(name))[1]=auth.uid()::text);
commit;
