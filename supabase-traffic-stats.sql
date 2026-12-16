-- HEAVARIA — statistiques de fréquentation
-- À exécuter une seule fois dans Supabase > SQL Editor.
create table if not exists public.site_visits (
  id bigint generated always as identity primary key,
  session_id uuid not null unique,
  page_path text not null default '/',
  created_at timestamptz not null default now()
);
create table if not exists public.active_visitors (
  session_id uuid primary key,
  last_seen timestamptz not null default now()
);
alter table public.site_visits enable row level security;
alter table public.active_visitors enable row level security;

create or replace function public.heavaria_record_visit(p_session_id uuid, p_page_path text default '/')
returns void language plpgsql security definer set search_path = public
as $$
begin
  if p_session_id is null then raise exception 'Session invalide'; end if;
  insert into public.site_visits(session_id,page_path)
  values (p_session_id,left(coalesce(p_page_path,'/'),300))
  on conflict (session_id) do nothing;
end;
$$;

create or replace function public.heavaria_heartbeat(p_session_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if p_session_id is null then raise exception 'Session invalide'; end if;
  insert into public.active_visitors(session_id,last_seen)
  values (p_session_id,now())
  on conflict (session_id) do update set last_seen=excluded.last_seen;
  delete from public.active_visitors where last_seen < now() - interval '3 minutes';
end;
$$;

create or replace function public.heavaria_traffic_stats()
returns jsonb language plpgsql security definer set search_path = public
as $$
declare result jsonb;
begin
  if (auth.jwt()->>'email') is distinct from 'inesrochdy6@gmail.com' then
    raise exception 'Accès réservé à l’administratrice';
  end if;
  select jsonb_build_object(
    'total_visits',(select count(*) from public.site_visits),
    'today',(select count(*) from public.site_visits where created_at >= now()-interval '24 hours'),
    'week',(select count(*) from public.site_visits where created_at >= now()-interval '7 days'),
    'month',(select count(*) from public.site_visits where created_at >= now()-interval '30 days'),
    'active_now',(select count(*) from public.active_visitors where last_seen >= now()-interval '2 minutes')
  ) into result;
  return result;
end;
$$;

revoke all on function public.heavaria_record_visit(uuid,text) from public;
revoke all on function public.heavaria_heartbeat(uuid) from public;
revoke all on function public.heavaria_traffic_stats() from public;
grant execute on function public.heavaria_record_visit(uuid,text) to anon,authenticated;
grant execute on function public.heavaria_heartbeat(uuid) to anon,authenticated;
grant execute on function public.heavaria_traffic_stats() to authenticated;
