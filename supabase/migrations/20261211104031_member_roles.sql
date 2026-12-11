-- Every existing and new member starts as a user. Assign administrators in
-- Supabase Table Editor (public.profiles.role) or from trusted server tooling.
begin;
set local lock_timeout = '5s';

create type public.member_role as enum ('user', 'administrator');
alter table public.profiles
  add column role public.member_role not null default 'user';

-- RLS controls whose profile can be changed; column grants protect the role.
-- A member must never be able to promote themselves through the Data API.
revoke update on public.profiles from public, anon, authenticated;
grant update (
  first_name, last_name, avatar_url, avatar_path, bio, email, hometown,
  city, country, latitude, longitude, study, university, job, company,
  visibility, discoverable
) on public.profiles to authenticated;

comment on column public.profiles.role is
  'CSMN role: user or administrator. Managed by the project owner; not editable by members.';
commit;
