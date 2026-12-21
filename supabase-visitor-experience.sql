-- HEAVARIA — boîte à idées artistique et passeport visiteur
-- À exécuter une seule fois dans Supabase > SQL Editor.
create table if not exists public.artistic_ideas (
 id uuid primary key default gen_random_uuid(),
 display_name text not null default 'Visiteur HEAVARIA' check (char_length(btrim(display_name)) between 1 and 60),
 idea_text text not null check (char_length(btrim(idea_text)) between 12 and 1200),
 approved boolean not null default false,
 created_at timestamptz not null default now()
);
alter table public.artistic_ideas enable row level security;
drop policy if exists "Public submits artistic ideas" on public.artistic_ideas;
create policy "Public submits artistic ideas" on public.artistic_ideas for insert to anon,authenticated with check (approved=false and char_length(btrim(display_name)) between 1 and 60 and char_length(btrim(idea_text)) between 12 and 1200);
drop policy if exists "Public reads approved artistic ideas" on public.artistic_ideas;
create policy "Public reads approved artistic ideas" on public.artistic_ideas for select to anon,authenticated using (approved=true);
drop policy if exists "HEAVARIA admin manages artistic ideas" on public.artistic_ideas;
create policy "HEAVARIA admin manages artistic ideas" on public.artistic_ideas for all to authenticated using ((auth.jwt()->>'email')='inesrochdy6@gmail.com') with check ((auth.jwt()->>'email')='inesrochdy6@gmail.com');
grant select,insert on public.artistic_ideas to anon,authenticated;
grant update,delete on public.artistic_ideas to authenticated;

create table if not exists public.visitor_passport_visits (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 visited_on date not null default (now() at time zone 'utc')::date,
 created_at timestamptz not null default now(),
 unique(user_id,visited_on)
);
alter table public.visitor_passport_visits enable row level security;
drop policy if exists "Visitors record own passport visit" on public.visitor_passport_visits;
create policy "Visitors record own passport visit" on public.visitor_passport_visits for insert to authenticated with check (auth.uid()=user_id);
drop policy if exists "Visitors read own passport visits" on public.visitor_passport_visits;
create policy "Visitors read own passport visits" on public.visitor_passport_visits for select to authenticated using (auth.uid()=user_id);
grant insert,select on public.visitor_passport_visits to authenticated;

create table if not exists public.visitor_passport_stamps (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 stamp_key text not null check (stamp_key in ('premiere_visite','premier_coeur','collectionneur','habitude')),
 earned_at timestamptz not null default now(),
 unique(user_id,stamp_key)
);
alter table public.visitor_passport_stamps enable row level security;
drop policy if exists "Visitors read own passport stamps" on public.visitor_passport_stamps;
create policy "Visitors read own passport stamps" on public.visitor_passport_stamps for select to authenticated using (auth.uid()=user_id);
grant select on public.visitor_passport_stamps to authenticated;

create or replace function public.heavaria_record_passport_visit()
returns void language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 insert into public.visitor_passport_visits(user_id,visited_on)
 values(auth.uid(),(now() at time zone 'utc')::date)
 on conflict(user_id,visited_on) do nothing;
end; $$;
revoke all on function public.heavaria_record_passport_visit() from public;
grant execute on function public.heavaria_record_passport_visit() to authenticated;

create or replace function public.heavaria_sync_passport()
returns void language plpgsql security definer set search_path=public as $$
declare uid uuid:=auth.uid(); visit_count integer; like_count integer;
begin
 if uid is null then raise exception 'Authentication required'; end if;
 select count(*) into visit_count from public.visitor_passport_visits where user_id=uid;
 select count(*) into like_count from public.artwork_likes where user_id=uid;
 if visit_count>=1 then insert into public.visitor_passport_stamps(user_id,stamp_key) values(uid,'premiere_visite') on conflict do nothing; end if;
 if visit_count>=5 then insert into public.visitor_passport_stamps(user_id,stamp_key) values(uid,'habitude') on conflict do nothing; end if;
 if like_count>=1 then insert into public.visitor_passport_stamps(user_id,stamp_key) values(uid,'premier_coeur') on conflict do nothing; end if;
 if like_count>=5 then insert into public.visitor_passport_stamps(user_id,stamp_key) values(uid,'collectionneur') on conflict do nothing; end if;
end; $$;
revoke all on function public.heavaria_sync_passport() from public;
grant execute on function public.heavaria_sync_passport() to authenticated;
