-- HEAVARIA : activer le choix manuel des nouvelles arrivées depuis l'administration.
-- À exécuter une seule fois dans Supabase > SQL Editor.
ALTER TABLE public.artworks
ADD COLUMN IF NOT EXISTS is_new boolean NOT NULL DEFAULT false;
