-- Apply after the community migration. No existing passwords or saved content change.
begin;
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- Auth owns password hashing. This trigger observes a successful hash change;
-- it never reads or stores plaintext passwords. A new administrator reset nonce
-- distinguishes a temporary password reset from the member choosing a password.
create function private.track_password_setup() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if coalesce(new.encrypted_password, '') <> '' then
      new.raw_app_meta_data = coalesce(new.raw_app_meta_data, '{}'::jsonb)
        || jsonb_build_object('password_change_required', true);
    end if;
  elsif (new.raw_app_meta_data->>'password_setup_id') is distinct from
        (old.raw_app_meta_data->>'password_setup_id') then
    new.raw_app_meta_data = coalesce(new.raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object('password_change_required', true);
  elsif new.encrypted_password is distinct from old.encrypted_password
        and coalesce(new.encrypted_password, '') <> ''
        and old.raw_app_meta_data->>'password_change_required' = 'true' then
    new.raw_app_meta_data = coalesce(new.raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object('password_change_required', false);
  end if;
  return new;
end $$;
revoke all on function private.track_password_setup() from public, anon, authenticated;
create trigger csmn_password_setup before insert or update on auth.users
  for each row execute function private.track_password_setup();

-- Live Auth metadata, not stale JWT claims or editable user metadata.
-- SECURITY DEFINER is necessary to read the caller's Auth record only.
create function private.password_ready() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from auth.users u where u.id = (select auth.uid())
    and coalesce(u.raw_app_meta_data->>'password_change_required','false') <> 'true');
$$;
revoke all on function private.password_ready() from public, anon;
grant execute on function private.password_ready() to authenticated;

do $$ declare t text; begin
  foreach t in array array['profiles','saved_items','collections','collection_items','contacts','registrations','discussions','replies','reactions','reply_reactions','messages','blocks','reports'] loop
    execute format('create policy password_setup_complete on public.%I as restrictive for all to authenticated using ((select private.password_ready())) with check ((select private.password_ready()))',t);
  end loop;
end $$;
create policy avatar_password_setup_complete on storage.objects as restrictive
  for all to authenticated
  using (bucket_id <> 'avatars' or (select private.password_ready()))
  with check (bucket_id <> 'avatars' or (select private.password_ready()));

-- Definer RPCs bypass RLS, so they need the same check explicitly.
create or replace function public.community_members() returns setof jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',p.id,'first_name',p.first_name,'last_name',p.last_name,'avatar_url',p.avatar_url,'avatar_path',p.avatar_path,'bio',p.bio,'discoverable',p.discoverable)
 || case when coalesce((p.visibility->>'email')::boolean,false) then jsonb_build_object('email',p.email) else '{}'::jsonb end
 || case when coalesce((p.visibility->>'hometown')::boolean,false) then jsonb_build_object('hometown',p.hometown) else '{}'::jsonb end
 || case when coalesce((p.visibility->>'location')::boolean,false) then jsonb_build_object('city',p.city,'country',p.country) else '{}'::jsonb end
 || case when p.discoverable and coalesce((p.visibility->>'location')::boolean,false) then jsonb_build_object('latitude',p.latitude,'longitude',p.longitude) else '{}'::jsonb end
 || case when coalesce((p.visibility->>'education')::boolean,false) then jsonb_build_object('study',p.study,'university',p.university) else '{}'::jsonb end
 || case when coalesce((p.visibility->>'work')::boolean,false) then jsonb_build_object('job',p.job,'company',p.company) else '{}'::jsonb end
 from public.profiles p where private.password_ready() and auth.uid() is not null
 and not exists(select 1 from public.blocks b where (b.user_id=auth.uid() and b.blocked_id=p.id) or (b.blocked_id=auth.uid() and b.user_id=p.id));
$$;
create or replace function public.can_message(other_id uuid) returns boolean language sql stable security definer set search_path='' as $$
 select private.password_ready() and auth.uid() is not null and auth.uid()<>other_id and not exists(select 1 from public.blocks b where (b.user_id=auth.uid() and b.blocked_id=other_id) or (b.user_id=other_id and b.blocked_id=auth.uid()));
$$;
create or replace function public.mark_messages_read(other_id uuid) returns void language sql security definer set search_path='' as $$
 update public.messages set read_at=now() where private.password_ready() and recipient_id=auth.uid() and sender_id=other_id and read_at is null;
$$;

commit;
