-- New profiles share their details with signed-in members by default.
-- Existing profiles and their saved privacy choices are not changed.
begin;
set local lock_timeout = '5s';

alter table public.profiles
  alter column visibility set default
    '{"email":true,"hometown":true,"location":true,"education":true,"work":true}'::jsonb,
  alter column discoverable set default true;

commit;
