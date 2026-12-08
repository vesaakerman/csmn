-- CSMN community. Run once in the Supabase SQL editor or with supabase db push.
begin;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 first_name text not null default '' check (char_length(first_name)<=80),
 last_name text not null default '' check (char_length(last_name)<=80),
 avatar_url text, avatar_path text, bio text not null default '' check (char_length(bio)<=500),
 email text not null default '', hometown text not null default '', city text not null default '', country text not null default '',
 latitude double precision check(latitude between -90 and 90), longitude double precision check(longitude between -180 and 180),
 study text not null default '', university text not null default '', job text not null default '', company text not null default '',
 visibility jsonb not null default '{"email":false,"hometown":false,"location":false,"education":false,"work":false}',
 discoverable boolean not null default false,
 constraint location_pair check ((latitude is null)=(longitude is null)),
 constraint avatar_https check (avatar_url is null or avatar_url like 'https://%')
);
create table public.saved_items (user_id uuid not null references auth.users(id) on delete cascade,resource_id text not null,kind text not null check(kind in ('song','study')),primary key(user_id,resource_id));
create table public.collections (id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,name text not null check(char_length(trim(name)) between 1 and 80),kind text not null check(kind in ('song','study')),unique(id,user_id));
create table public.collection_items (collection_id uuid not null,user_id uuid not null,resource_id text not null,primary key(collection_id,resource_id),foreign key(collection_id,user_id) references public.collections(id,user_id) on delete cascade,foreign key(user_id,resource_id) references public.saved_items(user_id,resource_id) on delete cascade);
create table public.contacts (user_id uuid not null references auth.users(id) on delete cascade,contact_id uuid not null references public.profiles(id) on delete cascade,primary key(user_id,contact_id),check(user_id<>contact_id));
create table public.registrations (user_id uuid not null references auth.users(id) on delete cascade,event_id text not null,created_at timestamptz not null default now(),primary key(user_id,event_id));
create table public.discussions (id uuid primary key default gen_random_uuid(),author_id uuid not null references public.profiles(id) on delete cascade,title text not null check(char_length(trim(title)) between 5 and 160),body text not null check(char_length(trim(body)) between 1 and 10000),created_at timestamptz not null default now());
create table public.replies (id uuid primary key default gen_random_uuid(),discussion_id uuid not null references public.discussions(id) on delete cascade,author_id uuid not null references public.profiles(id) on delete cascade,body text not null check(char_length(trim(body)) between 1 and 10000),parent_id uuid,created_at timestamptz not null default now(),unique(id,discussion_id),foreign key(parent_id,discussion_id) references public.replies(id,discussion_id) on delete cascade);
create table public.reactions (discussion_id uuid not null references public.discussions(id) on delete cascade,user_id uuid not null references auth.users(id) on delete cascade,primary key(discussion_id,user_id));
create table public.reply_reactions (reply_id uuid not null references public.replies(id) on delete cascade,user_id uuid not null references auth.users(id) on delete cascade,primary key(reply_id,user_id));
create table public.blocks (user_id uuid not null references auth.users(id) on delete cascade,blocked_id uuid not null references public.profiles(id) on delete cascade,primary key(user_id,blocked_id),check(user_id<>blocked_id));
create table public.messages (id uuid primary key default gen_random_uuid(),sender_id uuid not null references public.profiles(id) on delete cascade,recipient_id uuid not null references public.profiles(id) on delete cascade,body text not null check(char_length(trim(body)) between 1 and 4000),created_at timestamptz not null default now(),read_at timestamptz,check(sender_id<>recipient_id));
create table public.reports (id uuid primary key default gen_random_uuid(),reporter_id uuid not null references auth.users(id) on delete cascade,target_type text not null check(target_type in ('member','discussion','reply','message')),target_id text not null,reason text not null check(char_length(trim(reason)) between 5 and 2000),created_at timestamptz not null default now());
create index messages_recipient on public.messages(recipient_id,created_at desc);
create index messages_sender on public.messages(sender_id,created_at desc);
create index replies_discussion on public.replies(discussion_id,created_at);
create index discussions_created on public.discussions(created_at desc);
create index blocks_reverse on public.blocks(blocked_id,user_id);

create function public.create_member_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,email,first_name,last_name) values(new.id,coalesce(new.email,''),left(coalesce(new.raw_user_meta_data->>'first_name',''),80),left(coalesce(new.raw_user_meta_data->>'last_name',''),80));
 return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.create_member_profile();
insert into public.profiles(id,email) select id,coalesce(email,'') from auth.users on conflict do nothing;

-- The profile table is PRIVATE. The directory is a projection that never returns hidden values.
create function public.community_members() returns setof jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',p.id,'first_name',p.first_name,'last_name',p.last_name,'avatar_url',p.avatar_url,'avatar_path',p.avatar_path,'bio',p.bio,'discoverable',p.discoverable)
 || case when coalesce((p.visibility->>'email')::boolean,false) then jsonb_build_object('email',p.email) else '{}'::jsonb end
 || case when coalesce((p.visibility->>'hometown')::boolean,false) then jsonb_build_object('hometown',p.hometown) else '{}'::jsonb end
 || case when coalesce((p.visibility->>'location')::boolean,false) then jsonb_build_object('city',p.city,'country',p.country) else '{}'::jsonb end
 || case when p.discoverable and coalesce((p.visibility->>'location')::boolean,false) then jsonb_build_object('latitude',p.latitude,'longitude',p.longitude) else '{}'::jsonb end
 || case when coalesce((p.visibility->>'education')::boolean,false) then jsonb_build_object('study',p.study,'university',p.university) else '{}'::jsonb end
 || case when coalesce((p.visibility->>'work')::boolean,false) then jsonb_build_object('job',p.job,'company',p.company) else '{}'::jsonb end
 from public.profiles p where auth.uid() is not null
 and not exists(select 1 from public.blocks b where (b.user_id=auth.uid() and b.blocked_id=p.id) or (b.blocked_id=auth.uid() and b.user_id=p.id));
$$;
create function public.can_message(other_id uuid) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and auth.uid()<>other_id and not exists(select 1 from public.blocks b where (b.user_id=auth.uid() and b.blocked_id=other_id) or (b.user_id=other_id and b.blocked_id=auth.uid()));
$$;
create function public.mark_messages_read(other_id uuid) returns void language sql security definer set search_path='' as $$
 update public.messages set read_at=now() where recipient_id=auth.uid() and sender_id=other_id and read_at is null;
$$;
-- Bound write frequency for basic spam protection. Dashboard moderation remains available to operators.
create function public.check_post_rate() returns trigger language plpgsql security definer set search_path='' as $$
declare n integer; actor uuid;
begin
 actor=auth.uid();
 perform pg_advisory_xact_lock(hashtext(actor::text));
 if tg_table_name='messages' then select count(*) into n from public.messages where sender_id=actor and created_at>now()-interval '1 minute';
 elsif tg_table_name='replies' then select count(*) into n from public.replies where author_id=actor and created_at>now()-interval '1 minute';
 else select count(*) into n from public.discussions where author_id=actor and created_at>now()-interval '1 minute'; end if;
 if n>=20 then raise exception 'Please wait a minute before posting again.'; end if;
 new.created_at=now();
 if tg_table_name='messages' then new.read_at=null; end if;
 return new;
end $$;
create trigger messages_rate before insert on public.messages for each row execute function public.check_post_rate();
create trigger replies_rate before insert on public.replies for each row execute function public.check_post_rate();
create trigger discussions_rate before insert on public.discussions for each row execute function public.check_post_rate();

do $$ declare t text; begin
 foreach t in array array['profiles','saved_items','collections','collection_items','contacts','registrations','discussions','replies','reactions','reply_reactions','messages','blocks','reports'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon, authenticated',t);
 end loop;
end $$;
grant select,update on public.profiles to authenticated;
create policy profile_read on public.profiles for select to authenticated using(id=auth.uid());
create policy profile_update on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());

do $$ declare t text; begin
 foreach t in array array['saved_items','collections','collection_items','contacts','registrations','blocks'] loop
 execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 execute format('create policy own_rows on public.%I for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid())',t);
 end loop;
end $$;
grant select,insert,delete on public.discussions,public.replies to authenticated;
create policy discussion_read on public.discussions for select to authenticated using(true);
create policy discussion_insert on public.discussions for insert to authenticated with check(author_id=auth.uid());
create policy discussion_delete on public.discussions for delete to authenticated using(author_id=auth.uid());
create policy reply_read on public.replies for select to authenticated using(true);
create policy reply_insert on public.replies for insert to authenticated with check(author_id=auth.uid());
create policy reply_delete on public.replies for delete to authenticated using(author_id=auth.uid());
grant select,insert,delete on public.reactions,public.reply_reactions to authenticated;
create policy reaction_read on public.reactions for select to authenticated using(true);
create policy reaction_insert on public.reactions for insert to authenticated with check(user_id=auth.uid());
create policy reaction_delete on public.reactions for delete to authenticated using(user_id=auth.uid());
create policy reply_reaction_read on public.reply_reactions for select to authenticated using(true);
create policy reply_reaction_insert on public.reply_reactions for insert to authenticated with check(user_id=auth.uid());
create policy reply_reaction_delete on public.reply_reactions for delete to authenticated using(user_id=auth.uid());
grant select,insert on public.messages to authenticated;
create policy message_read on public.messages for select to authenticated using(sender_id=auth.uid() or recipient_id=auth.uid());
create policy message_insert on public.messages for insert to authenticated with check(sender_id=auth.uid() and public.can_message(recipient_id));
grant select,insert on public.reports to authenticated;
create policy report_read on public.reports for select to authenticated using(reporter_id=auth.uid());
create policy report_insert on public.reports for insert to authenticated with check(reporter_id=auth.uid());
revoke all on function public.community_members(), public.can_message(uuid), public.mark_messages_read(uuid), public.create_member_profile(), public.check_post_rate() from public,anon;
grant execute on function public.community_members(), public.can_message(uuid), public.mark_messages_read(uuid) to authenticated;

-- Avatars are visible to signed-in community members only.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('avatars','avatars',false,2097152,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
create policy avatar_read on storage.objects for select to authenticated using(bucket_id='avatars');
create policy avatar_insert on storage.objects for insert to authenticated with check(bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy avatar_update on storage.objects for update to authenticated using(bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text) with check(bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy avatar_delete on storage.objects for delete to authenticated using(bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
-- Store avatar object paths separately; signed URLs are generated on reads.

grant select,update on public.profiles to authenticated;
-- Ensure replicas enforce SELECT policies for incoming realtime changes.
alter publication supabase_realtime add table public.messages,public.discussions,public.replies,public.reactions,public.reply_reactions;
commit;
