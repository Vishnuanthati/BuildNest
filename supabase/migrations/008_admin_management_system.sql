-- 008_admin_management_system.sql
-- Comprehensive RealHouz Admin Dashboard & Management System Schema Extension
-- Preserves all existing tables, triggers, and RLS policies without destructive changes.

begin;

-- 1. Admin Roles & Accounts
create table if not exists public.admin_accounts (
  id text primary key,
  username text unique not null,
  email text unique not null,
  full_name text not null,
  avatar_url text,
  password_hash text not null,
  admin_role text not null default 'super_admin' check (
    admin_role in (
      'super_admin',
      'verification_admin',
      'property_admin',
      'construction_admin',
      'support_admin',
      'content_admin',
      'finance_admin'
    )
  ),
  custom_permissions jsonb not null default '[]'::jsonb,
  status text not null default 'Active' check (status in ('Active', 'Suspended', 'Locked', 'Deactivated')),
  two_factor_enabled boolean not null default false,
  two_factor_secret text,
  failed_login_attempts integer not null default 0,
  locked_until timestamptz,
  last_login_at timestamptz,
  last_active_at timestamptz,
  password_changed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_admin_accounts_email on public.admin_accounts (lower(email));
create index if not exists idx_admin_accounts_role on public.admin_accounts (admin_role);

create table if not exists public.admin_login_history (
  id uuid primary key default gen_random_uuid(),
  admin_id text references public.admin_accounts(id) on delete set null,
  email_or_username text not null,
  ip_address text,
  user_agent text,
  status text not null check (status in ('Success', 'Failed', '2FA Required', 'Locked', 'Logged Out', 'Session Expired')),
  reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_login_history_created on public.admin_login_history (created_at desc);

-- 2. Extend profiles with administrative status & metadata safely
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists auth_provider text default 'email';
alter table public.profiles add column if not exists account_status text not null default 'Active';
alter table public.profiles add column if not exists status_reason text;
alter table public.profiles add column if not exists last_login_at timestamptz;
alter table public.profiles add column if not exists archived_at timestamptz;
alter table public.profiles add column if not exists deletion_requested_at timestamptz;
alter table public.profiles add column if not exists communication_prefs jsonb not null default '{"transactional":true,"promotional":true}'::jsonb;
alter table public.profiles add column if not exists created_at timestamptz not null default now();

-- 3. Verification Documents & Property Approval Requests
create table if not exists public.verification_documents (
  id text primary key,
  owner_type text not null check (owner_type in ('seller', 'property', 'builder', 'project')),
  owner_id text not null,
  owner_name text not null,
  doc_key text not null,
  label text not null,
  original_name text not null,
  mime_type text not null,
  file_size integer not null default 0,
  storage_path text,
  status text not null default 'Pending' check (
    status in ('Pending', 'Under Review', 'Verified', 'Rejected', 'Expired', 'Missing', 'Resubmitted')
  ),
  expires_at date,
  ocr_extracted_text text,
  completeness_score integer not null default 100,
  consistency_flags jsonb not null default '[]'::jsonb,
  checklist jsonb not null default '{}'::jsonb,
  internal_notes text not null default '',
  reviewed_by text,
  reviewed_at timestamptz,
  history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_verification_docs_status on public.verification_documents (status);
create index if not exists idx_verification_docs_owner on public.verification_documents (owner_type, owner_id);

create table if not exists public.property_approval_requests (
  id text primary key,
  property_id text not null,
  property_name text not null,
  property_kind text not null,
  seller_id text,
  seller_name text not null,
  seller_email text not null,
  district text not null,
  locality text not null,
  price numeric not null default 0,
  area numeric not null default 0,
  status text not null default 'Pending' check (status in ('Pending', 'Under Review', 'Approved', 'Rejected', 'Changes Requested')),
  checks jsonb not null default '{}'::jsonb,
  duplicate_candidates jsonb not null default '[]'::jsonb,
  review_notes text not null default '',
  decision_reason text,
  reviewed_by text,
  reviewed_at timestamptz,
  submitted_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_prop_approvals_status on public.property_approval_requests (status);

-- 4. Builders & Contractors
create table if not exists public.builders (
  id text primary key,
  company_name text not null,
  contact_person text not null,
  email text not null,
  phone text not null,
  office_location text not null,
  service_locations jsonb not null default '[]'::jsonb,
  experience_years integer not null default 1,
  specializations jsonb not null default '[]'::jsonb,
  registration_number text,
  documents jsonb not null default '[]'::jsonb,
  completed_projects integer not null default 0,
  ongoing_projects integer not null default 0,
  min_rate_sqft numeric not null default 1650,
  max_rate_sqft numeric not null default 3200,
  rating numeric(3,2) not null default 4.50,
  verification_status text not null default 'Pending' check (verification_status in ('Pending', 'Verified', 'Rejected')),
  account_status text not null default 'Active' check (account_status in ('Active', 'Deactivated', 'Suspended')),
  recommendation_eligible boolean not null default true,
  quotations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Construction Materials & Labour Categories
create table if not exists public.construction_materials (
  id text primary key,
  name text not null,
  category text not null,
  brand text not null,
  grade text not null,
  quality_level text not null check (quality_level in ('Economy', 'Standard', 'Premium', 'Luxury')),
  unit text not null,
  price_per_unit numeric not null check (price_per_unit >= 0),
  supplier_name text not null,
  supplier_contact text,
  available_locations jsonb not null default '[]'::jsonb,
  availability text not null default 'In Stock' check (availability in ('In Stock', 'Low Stock', 'Out of Stock', 'Seasonal')),
  suitable_building_types jsonb not null default '[]'::jsonb,
  climate_suitability text not null default 'Hot & Semi-Arid (Telangana)',
  alternatives jsonb not null default '[]'::jsonb,
  archived boolean not null default false,
  last_price_update timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_materials_category on public.construction_materials (category);

create table if not exists public.labour_categories (
  id text primary key,
  category_name text unique not null,
  daily_rate_inr numeric not null check (daily_rate_inr >= 0),
  location_multipliers jsonb not null default '{}'::jsonb,
  productivity_sqft_per_day numeric not null default 25,
  available_workforce integer not null default 50,
  stage_allocation jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 6. Managed User Projects & 14-Stage Construction Tracking
create table if not exists public.managed_projects (
  id text primary key,
  name text not null,
  user_id text not null,
  user_name text not null,
  user_email text not null,
  property_id text,
  property_location text not null,
  assigned_builder_id text,
  assigned_architect text,
  design_id text,
  estimated_budget numeric not null default 0,
  actual_expenses numeric not null default 0,
  estimated_completion_date date,
  planned_progress_pct numeric not null default 0,
  actual_progress_pct numeric not null default 0,
  project_status text not null default 'Planning' check (
    project_status in (
      'Planning',
      'Design in Progress',
      'Awaiting Approval',
      'Ready for Construction',
      'Under Construction',
      'On Hold',
      'Delayed',
      'Completed',
      'Cancelled'
    )
  ),
  current_construction_stage text not null default 'Site survey',
  interior_status text not null default 'Not Started',
  estimated_duration_days integer not null default 240,
  stages jsonb not null default '[]'::jsonb,
  site_photos jsonb not null default '[]'::jsonb,
  documents jsonb not null default '[]'::jsonb,
  issues jsonb not null default '[]'::jsonb,
  quality_reports jsonb not null default '[]'::jsonb,
  material_shortages jsonb not null default '[]'::jsonb,
  workforce_shortages jsonb not null default '[]'::jsonb,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_managed_projects_status on public.managed_projects (project_status);

-- 7. Bookings & Transactions
create table if not exists public.platform_bookings (
  id text primary key,
  user_id text not null,
  user_name text not null,
  user_email text not null,
  seller_id text,
  seller_name text not null,
  property_id text not null,
  property_name text not null,
  booking_amount numeric not null default 0,
  transaction_id text not null,
  payment_date timestamptz not null default now(),
  payment_method text not null default 'Bank Transfer / NEFT',
  payment_status text not null default 'Pending' check (payment_status in ('Pending', 'Completed', 'Failed', 'Disputed', 'Refunded')),
  booking_status text not null default 'Reserved' check (booking_status in ('Requested', 'Reserved', 'Confirmed', 'Cancelled', 'Completed')),
  refund_status text not null default 'None' check (refund_status in ('None', 'Requested', 'Approved', 'Processed', 'Rejected')),
  milestone_label text,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Reviews & Ratings
create table if not exists public.platform_reviews (
  id text primary key,
  user_id text not null,
  user_name text not null,
  entity_type text not null check (
    entity_type in ('Property', 'Seller', 'Builder', 'Contractor', 'Construction Service', 'Interior Design', 'Platform')
  ),
  entity_id text not null,
  entity_name text not null,
  rating integer not null check (rating between 1 and 5),
  content text not null,
  reported boolean not null default false,
  report_reason text,
  suspicious_flag boolean not null default false,
  moderation_status text not null default 'Pending' check (
    moderation_status in ('Pending', 'Approved', 'Hidden', 'Removed')
  ),
  moderation_reason text,
  moderated_by text,
  moderated_at timestamptz,
  created_at timestamptz not null default now()
);

-- 9. Complaints & Support Tickets
create table if not exists public.support_tickets (
  id text primary key,
  requester_id text not null,
  requester_name text not null,
  requester_email text not null,
  requester_role text not null default 'buyer',
  category text not null,
  subject text not null,
  description text not null,
  evidence_urls jsonb not null default '[]'::jsonb,
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High', 'Critical')),
  assigned_admin text,
  status text not null default 'Open' check (
    status in ('Open', 'In Progress', 'Awaiting Response', 'Resolved', 'Rejected', 'Closed', 'Reopened')
  ),
  conversation jsonb not null default '[]'::jsonb,
  internal_notes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_support_tickets_status on public.support_tickets (status);

-- 10. Notifications & Automated Email Templates
create table if not exists public.platform_notifications (
  id text primary key,
  audience text not null,
  recipient_emails jsonb not null default '[]'::jsonb,
  notification_type text not null,
  channels jsonb not null default '["in_app"]'::jsonb,
  title text not null,
  body text not null,
  scheduled_for timestamptz,
  delivery_status text not null default 'Sent' check (delivery_status in ('Draft', 'Scheduled', 'Sent', 'Partial', 'Failed')),
  read_by jsonb not null default '[]'::jsonb,
  error_message text,
  created_by text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.email_templates (
  id text primary key,
  slug text unique not null,
  name text not null,
  subject text not null,
  body_text text not null,
  variables jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  updated_by text,
  updated_at timestamptz not null default now()
);

-- 11. AI Usage Logs
create table if not exists public.ai_usage_logs (
  id text primary key,
  feature text not null,
  provider text not null,
  model text not null,
  status text not null check (status in ('Success', 'Fallback', 'Failed', 'Blocked')),
  response_time_ms integer not null default 0,
  estimated_cost_usd numeric(10,6) not null default 0,
  user_id text,
  error_message text,
  user_feedback text,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_usage_created on public.ai_usage_logs (created_at desc);

-- 12. Website CMS & Version History
create table if not exists public.website_cms_sections (
  key text primary key,
  title text not null,
  status text not null default 'Published' check (status in ('Published', 'Draft', 'Unpublished')),
  content jsonb not null default '{}'::jsonb,
  versions jsonb not null default '[]'::jsonb,
  updated_by text,
  updated_at timestamptz not null default now()
);

-- 13. Fraud Alerts, Append-Only Admin Activity Logs, Settings & Backups
create table if not exists public.fraud_alerts (
  id text primary key,
  category text not null,
  severity text not null check (severity in ('Low', 'Medium', 'High', 'Critical')),
  entity_type text not null,
  entity_id text not null,
  entity_label text not null,
  summary text not null,
  indicators jsonb not null default '[]'::jsonb,
  status text not null default 'Pending Review' check (status in ('Pending Review', 'Investigating', 'Confirmed Action Taken', 'Dismissed')),
  reviewed_by text,
  review_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_activity_logs (
  id text primary key,
  admin_id text not null,
  admin_name text not null,
  admin_role text not null,
  action text not null,
  module text not null,
  target_type text not null,
  target_id text not null,
  target_label text not null,
  previous_value jsonb,
  updated_value jsonb,
  reason text,
  status text not null default 'Success',
  request_id text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_activity_created on public.admin_activity_logs (created_at desc);
create index if not exists idx_admin_activity_module on public.admin_activity_logs (module);

-- Protect admin_activity_logs against modification and deletion
create or replace function public.prevent_audit_tampering() returns trigger
language plpgsql as $$
begin
  raise exception 'Admin activity audit logs are immutable and cannot be modified or deleted.';
end;
$$;

drop trigger if exists trg_immutable_admin_activity_logs on public.admin_activity_logs;
create trigger trg_immutable_admin_activity_logs
before update or delete on public.admin_activity_logs
for each row execute function public.prevent_audit_tampering();

create table if not exists public.platform_settings (
  key text primary key,
  value jsonb not null,
  updated_by text,
  updated_at timestamptz not null default now()
);

create table if not exists public.backup_records (
  id text primary key,
  backup_type text not null check (backup_type in ('Scheduled', 'Manual', 'Pre-Restore Snapshot')),
  status text not null check (status in ('Completed', 'Failed', 'In Progress')),
  size_bytes bigint not null default 0,
  collections_included jsonb not null default '[]'::jsonb,
  triggered_by text not null,
  notes text,
  created_at timestamptz not null default now()
);

-- Enable RLS across all new admin tables (restricted strictly to server / is_admin())
alter table public.admin_accounts enable row level security;
alter table public.admin_login_history enable row level security;
alter table public.verification_documents enable row level security;
alter table public.property_approval_requests enable row level security;
alter table public.builders enable row level security;
alter table public.construction_materials enable row level security;
alter table public.labour_categories enable row level security;
alter table public.managed_projects enable row level security;
alter table public.platform_bookings enable row level security;
alter table public.platform_reviews enable row level security;
alter table public.support_tickets enable row level security;
alter table public.platform_notifications enable row level security;
alter table public.email_templates enable row level security;
alter table public.ai_usage_logs enable row level security;
alter table public.website_cms_sections enable row level security;
alter table public.fraud_alerts enable row level security;
alter table public.admin_activity_logs enable row level security;
alter table public.platform_settings enable row level security;
alter table public.backup_records enable row level security;

create policy admin_only_accounts on public.admin_accounts for all using (public.is_admin()) with check (public.is_admin());
create policy admin_only_login_history on public.admin_login_history for all using (public.is_admin()) with check (public.is_admin());
create policy admin_only_verif_docs on public.verification_documents for all using (public.is_admin()) with check (public.is_admin());
create policy admin_only_prop_approvals on public.property_approval_requests for all using (public.is_admin()) with check (public.is_admin());
create policy public_read_verified_builders on public.builders for select using (verification_status = 'Verified' and account_status = 'Active' or public.is_admin());
create policy admin_write_builders on public.builders for all using (public.is_admin()) with check (public.is_admin());
create policy public_read_materials on public.construction_materials for select using (not archived or public.is_admin());
create policy admin_write_materials on public.construction_materials for all using (public.is_admin()) with check (public.is_admin());
create policy public_read_labour on public.labour_categories for select using (active or public.is_admin());
create policy admin_write_labour on public.labour_categories for all using (public.is_admin()) with check (public.is_admin());
create policy admin_only_managed_projects on public.managed_projects for all using (public.is_admin()) with check (public.is_admin());
create policy admin_only_bookings on public.platform_bookings for all using (public.is_admin()) with check (public.is_admin());
create policy public_read_approved_reviews on public.platform_reviews for select using (moderation_status = 'Approved' or public.is_admin());
create policy admin_write_reviews on public.platform_reviews for all using (public.is_admin()) with check (public.is_admin());
create policy admin_only_support on public.support_tickets for all using (public.is_admin()) with check (public.is_admin());
create policy admin_only_notifications on public.platform_notifications for all using (public.is_admin()) with check (public.is_admin());
create policy admin_only_templates on public.email_templates for all using (public.is_admin()) with check (public.is_admin());
create policy admin_only_ai_logs on public.ai_usage_logs for all using (public.is_admin()) with check (public.is_admin());
create policy public_read_cms on public.website_cms_sections for select using (status = 'Published' or public.is_admin());
create policy admin_write_cms on public.website_cms_sections for all using (public.is_admin()) with check (public.is_admin());
create policy admin_only_fraud on public.fraud_alerts for all using (public.is_admin()) with check (public.is_admin());
create policy admin_read_activity_logs on public.admin_activity_logs for select using (public.is_admin());
create policy admin_insert_activity_logs on public.admin_activity_logs for insert with check (public.is_admin());
create policy admin_only_settings on public.platform_settings for all using (public.is_admin()) with check (public.is_admin());
create policy admin_only_backups on public.backup_records for all using (public.is_admin()) with check (public.is_admin());

commit;
