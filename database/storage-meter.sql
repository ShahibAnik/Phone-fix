-- Storage bar for the owner and developer sidebar.
-- Adds one read-only function. No tables, rows, policies or memberships are changed.
-- The limit below is the Supabase Free plan database size (500 MB).
-- If the project moves to a paid plan, change plan_limit_bytes (Pro includes 8 GB).
begin;

create or replace function public.pf_storage_percent()
returns numeric
language plpgsql stable security definer set search_path='' as $$
declare
  plan_limit_bytes constant bigint := 500::bigint * 1024 * 1024;
begin
  if not exists(
    select 1 from public.pf_members m
    where m.user_id=auth.uid() and m.store_id='philadelphia' and m.revoked_at is null
      and coalesce(m.team_role,m.role) in ('owner','developer')
      and (not exists(select 1 from phonefix_private.pin_credentials p where p.user_id=m.user_id)
        or exists(select 1 from phonefix_private.pin_credentials p join phonefix_private.pin_sessions s on s.user_id=p.user_id and s.version=p.version
                  where p.user_id=m.user_id and s.session_id=auth.jwt()->>'session_id' and s.expires_at>now()))
  ) then
    raise exception 'Only the owner or developer can see storage use' using errcode='42501';
  end if;
  return round(pg_catalog.pg_database_size(pg_catalog.current_database())*100.0/plan_limit_bytes,1);
end
$$;

revoke all on function public.pf_storage_percent() from public,anon;
grant execute on function public.pf_storage_percent() to authenticated;

commit;
