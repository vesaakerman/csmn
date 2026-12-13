-- Apply after password_accounts and member_roles. Existing registrations remain intact.
begin;
set local lock_timeout = '5s';

alter table public.registrations
  add column if not exists dietary_needs text
  constraint registrations_dietary_needs_length check (char_length(dietary_needs) <= 1000);
comment on column public.registrations.dietary_needs is
  'Optional event-specific dietary needs. Visible only to the registrant and administrators.';
-- Existing own_rows and password_setup_complete policies protect this column too.
create index if not exists registrations_event_id_idx on public.registrations(event_id);

-- Keep privileged reads in the private schema. They need to join Auth emails and
-- other members' registrations, which cannot be exposed through general RLS access.
-- Recheck the live role and password setup on every call, including summary calls.
create or replace function private.event_attendees(p_event_id text, p_details boolean default true)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  if (select auth.uid()) is null
     or not private.password_ready()
     or not exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'administrator') then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_event_id is null or p_event_id !~ '^[a-zA-Z0-9_.-]{1,200}$' then
    raise exception 'Invalid event' using errcode = '22023';
  end if;
  if not coalesce(p_details, false) then
    return jsonb_build_object('total', (select count(*) from public.registrations where event_id = p_event_id), 'attendees', '[]'::jsonb);
  end if;
  select jsonb_build_object('total', count(*), 'attendees', coalesce(jsonb_agg(
    jsonb_build_object(
      'user_id', r.user_id,
      'first_name', coalesce(p.first_name, ''),
      'last_name', coalesce(p.last_name, ''),
      'email', coalesce(u.email, ''),
      'registered_at', r.created_at,
      'dietary_needs', r.dietary_needs
    ) order by r.created_at, r.user_id
  ), '[]'::jsonb)) into result
  from public.registrations r
  join auth.users u on u.id = r.user_id
  left join public.profiles p on p.id = r.user_id
  where r.event_id = p_event_id;
  return result;
end;
$$;
revoke all on function private.event_attendees(text, boolean) from public, anon;
grant execute on function private.event_attendees(text, boolean) to authenticated;

create or replace function public.admin_event_registrations(p_event_id text, p_details boolean default true)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select private.event_attendees(p_event_id, p_details);
$$;
revoke all on function public.admin_event_registrations(text, boolean) from public, anon;
grant execute on function public.admin_event_registrations(text, boolean) to authenticated;

commit;
