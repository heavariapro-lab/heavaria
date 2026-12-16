-- HEAVARIA — fonctionnalités boutique et personnalisation
-- À exécuter une seule fois dans Supabase SQL Editor après le script initial.

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  instagram text not null,
  items jsonb not null,
  total numeric(10,2) not null default 0,
  status text not null default 'nouvelle' check (status in ('nouvelle','contactee','terminee','annulee')),
  created_at timestamptz not null default now()
);
alter table public.orders enable row level security;
drop policy if exists "Public can place orders" on public.orders;
create policy "Public can place orders" on public.orders for insert to anon, authenticated
  with check (status = 'nouvelle' and length(trim(first_name)) between 1 and 80 and length(trim(last_name)) between 1 and 80 and length(trim(instagram)) between 1 and 100);
drop policy if exists "Owner reads orders" on public.orders;
create policy "Owner reads orders" on public.orders for select to authenticated using ((auth.jwt()->>'email')='inesrochdy6@gmail.com');
drop policy if exists "Owner updates orders" on public.orders;
create policy "Owner updates orders" on public.orders for update to authenticated using ((auth.jwt()->>'email')='inesrochdy6@gmail.com') with check ((auth.jwt()->>'email')='inesrochdy6@gmail.com');
grant insert on public.orders to anon, authenticated;
grant select, update on public.orders to authenticated;

create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
drop policy if exists "Public reads site settings" on public.site_settings;
create policy "Public reads site settings" on public.site_settings for select using (true);
drop policy if exists "Owner manages site settings" on public.site_settings;
create policy "Owner manages site settings" on public.site_settings for all to authenticated
  using ((auth.jwt()->>'email')='inesrochdy6@gmail.com')
  with check ((auth.jwt()->>'email')='inesrochdy6@gmail.com');
grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;
insert into public.site_settings(id,settings) values (1,'{"theme":"classic","paper":"#f6f1e7","ink":"#201b17","accent":"#3158b8","rose":"#e58aa8","font":"Fraunces","intro":"on"}'::jsonb)
on conflict (id) do nothing;

create table if not exists public.decorative_images (
  image_key text primary key check (image_key in ('hero_one','hero_two','story_large','story_small')),
  image_url text not null,
  updated_at timestamptz not null default now()
);
alter table public.decorative_images enable row level security;
drop policy if exists "Public reads decorative images" on public.decorative_images;
create policy "Public reads decorative images" on public.decorative_images for select using (true);
drop policy if exists "Owner manages decorative images" on public.decorative_images;
create policy "Owner manages decorative images" on public.decorative_images for all to authenticated
  using ((auth.jwt()->>'email')='inesrochdy6@gmail.com')
  with check ((auth.jwt()->>'email')='inesrochdy6@gmail.com');
grant select on public.decorative_images to anon, authenticated;
grant insert, update, delete on public.decorative_images to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('decorative','decorative',true,10485760,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=10485760,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "Public can view decorative images" on storage.objects;
create policy "Public can view decorative images" on storage.objects for select using (bucket_id='decorative');
drop policy if exists "Owner uploads decorative images" on storage.objects;
create policy "Owner uploads decorative images" on storage.objects for insert to authenticated
  with check (bucket_id='decorative' and (auth.jwt()->>'email')='inesrochdy6@gmail.com');
drop policy if exists "Owner updates decorative images" on storage.objects;
create policy "Owner updates decorative images" on storage.objects for update to authenticated
  using (bucket_id='decorative' and (auth.jwt()->>'email')='inesrochdy6@gmail.com')
  with check (bucket_id='decorative' and (auth.jwt()->>'email')='inesrochdy6@gmail.com');
drop policy if exists "Owner deletes decorative images" on storage.objects;
create policy "Owner deletes decorative images" on storage.objects for delete to authenticated
  using (bucket_id='decorative' and (auth.jwt()->>'email')='inesrochdy6@gmail.com');
