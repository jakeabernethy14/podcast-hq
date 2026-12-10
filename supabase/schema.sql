create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '',
 role text not null default 'member' check (role in ('admin','member')),
 created_at timestamptz not null default now()
);
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 insert into public.profiles(id, display_name) values(new.id, coalesce(new.raw_user_meta_data->>'display_name','')) on conflict(id) do nothing;
 return new;
end; $$;
drop trigger if exists podcast_new_user on auth.users;
create trigger podcast_new_user after insert on auth.users for each row execute function public.handle_new_user();
insert into public.profiles(id,display_name) select id,coalesce(raw_user_meta_data->>'display_name','') from auth.users on conflict(id) do nothing;
create table if not exists public.episodes (
 id uuid primary key default gen_random_uuid(),
 guest text not null check (length(trim(guest)) between 1 and 200),
 title text not null default '',
 episode_number integer check (episode_number > 0),
 recording_date date,
 release_date date,
 status text not null default 'planned' check(status in ('planned','recorded','editing','ready','scheduled','published')),
 youtube_url text not null default '',
 notes text not null default '',
 created_at timestamptz not null default now()
);
create table if not exists public.wishlist (
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(trim(name)) between 1 and 200),
 occupation text not null default '',
 priority text not null default 'medium' check(priority in ('high','medium','low')),
 status text not null default 'wishlist' check(status in ('wishlist','contacted','in_talks','confirmed','declined')),
 contact text not null default '',
 notes text not null default '',
 created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
alter table public.episodes enable row level security;
alter table public.wishlist enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
revoke all on public.episodes, public.wishlist from anon;
grant select, insert, update, delete on public.episodes, public.wishlist to authenticated;
drop policy if exists profile_self on public.profiles;
create policy profile_self on public.profiles for select to authenticated using (id = (select auth.uid()));
drop policy if exists episode_team on public.episodes;
create policy episode_team on public.episodes for all to authenticated using (exists(select 1 from public.profiles where id = (select auth.uid()))) with check (exists(select 1 from public.profiles where id = (select auth.uid())));
drop policy if exists wishlist_team on public.wishlist;
create policy wishlist_team on public.wishlist for all to authenticated using (exists(select 1 from public.profiles where id = (select auth.uid()))) with check (exists(select 1 from public.profiles where id = (select auth.uid())));
grant all on public.profiles, public.episodes, public.wishlist to service_role;
-- After manually creating your first user in Authentication > Users, run separately:
-- update public.profiles set role='admin', display_name='Your name' where id=(select id from auth.users where email='YOUR_EMAIL');
