ALTER TABLE public.banners
  ADD COLUMN IF NOT EXISTS dim_background boolean NOT NULL DEFAULT true;
