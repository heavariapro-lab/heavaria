-- HEAVARIA — suivi privé des demandes clients + scènes d'aperçu
-- À exécuter une seule fois dans Supabase SQL Editor.

alter table public.orders add column if not exists customer_email text;
alter table public.orders add column if not exists tracking_code text;

-- Les demandes déjà enregistrées restent visibles dans l'administration.
update public.orders
set tracking_code = upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))
where tracking_code is null;
alter table public.orders alter column tracking_code set not null;
create unique index if not exists orders_tracking_code_uidx on public.orders(tracking_code);

drop policy if exists "Public can place orders" on public.orders;
create policy "Public can place orders" on public.orders
for insert to anon, authenticated
with check (
  status = 'nouvelle'
  and length(trim(first_name)) between 1 and 80
  and length(trim(last_name)) between 1 and 80
  and length(trim(instagram)) between 1 and 100
  and customer_email is not null
  and length(trim(customer_email)) between 5 and 254
  and tracking_code ~ '^[A-F0-9]{10}$'
);
grant insert on public.orders to anon, authenticated;

create or replace function public.heavaria_track_order(p_tracking_code text, p_email text)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'tracking_code', o.tracking_code,
    'first_name', o.first_name,
    'created_at', o.created_at,
    'status', o.status,
    'items', o.items,
    'total', o.total
  )
  from public.orders o
  where upper(o.tracking_code) = upper(trim(p_tracking_code))
    and lower(o.customer_email) = lower(trim(p_email))
  limit 1;
$$;
revoke all on function public.heavaria_track_order(text,text) from public;
grant execute on function public.heavaria_track_order(text,text) to anon, authenticated;

-- Scènes de pièces : images modifiables depuis l'administration.
create table if not exists public.room_scenes (
  scene_key text primary key check (scene_key in ('salon','chambre','bureau')),
  scene_url text not null,
  updated_at timestamptz not null default now()
);
alter table public.room_scenes enable row level security;
drop policy if exists "Public reads room scenes" on public.room_scenes;
create policy "Public reads room scenes" on public.room_scenes for select using (true);
drop policy if exists "Owner manages room scenes" on public.room_scenes;
create policy "Owner manages room scenes" on public.room_scenes
for all to authenticated
using ((auth.jwt()->>'email')='inesrochdy6@gmail.com')
with check ((auth.jwt()->>'email')='inesrochdy6@gmail.com');
grant select on public.room_scenes to anon, authenticated;
grant insert, update, delete on public.room_scenes to authenticated;
