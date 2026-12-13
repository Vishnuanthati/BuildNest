begin;
-- Keep a reproducible source version once published. Corrections require a new version.
create function public.immutable_rule_version() returns trigger language plpgsql set search_path=public as $$
begin
 if old.published and (new.version,new.effective_date,new.source_url,new.clause,new.applicability,new.exceptions,new.rules,new.amendment_review) is distinct from (old.version,old.effective_date,old.source_url,old.clause,old.applicability,old.exceptions,old.rules,old.amendment_review) then
  raise exception 'Published source versions are immutable; create a new version';
 end if;
 return new;
end $$;
create trigger source_version_immutable before update on public.rule_packs for each row execute function public.immutable_rule_version();
alter table public.visits add constraint visit_message_length check(char_length(message)<=2000 and char_length(seller_reply)<=2000);
alter table public.enquiries add constraint enquiry_message_length check(char_length(message) between 1 and 2000 and char_length(reply)<=2000);
alter table public.reports add constraint report_reason_length check(char_length(reason) between 1 and 2000);
-- Schema validation on the write surface complements UI checks. JSONB remains flexible
-- for immutable report snapshots, while source publication is explicitly administrator-only.
alter table public.rule_packs add constraint official_source_host check(source_url ~ '^https://([A-Za-z0-9-]+\.)+gov\.in(/|$)');
create trigger audit_reports after insert or update or delete on public.reports for each row execute function public.audit_change();
-- No anonymous execution of private mutation helpers.
revoke all on function public.new_profile() from public;
revoke all on function public.audit_change() from public;
revoke all on function public.guard_property() from public;
revoke all on function public.guard_response() from public;
revoke all on function public.immutable_rule_version() from public;
commit;
