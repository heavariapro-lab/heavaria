-- HEAVARIA : catégories d'œuvres
-- À exécuter une seule fois dans Supabase > SQL Editor.
alter table public.artworks
add column if not exists category text not null default 'Autres';

update public.artworks
set category = 'Autres'
where category is null or btrim(category) = '';
