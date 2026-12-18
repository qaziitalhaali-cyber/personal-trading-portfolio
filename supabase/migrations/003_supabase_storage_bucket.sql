-- ==============================================================================
-- Migration 003: Supabase Storage Bucket (1 GB Free Tier) & RLS Policies
-- ==============================================================================
-- Run this in your Supabase SQL Editor to create the private 'trading-media'
-- bucket and configure strict owner + selective public portfolio access.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'trading-media',
  'trading-media',
  false,
  15728640, -- 15 MB per file
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Drop policies first so migration is idempotent
DROP POLICY IF EXISTS "Owner can upload trading media" ON storage.objects;
DROP POLICY IF EXISTS "Owner can view own trading media" ON storage.objects;
DROP POLICY IF EXISTS "Owner can update own trading media" ON storage.objects;
DROP POLICY IF EXISTS "Owner can delete own trading media" ON storage.objects;
DROP POLICY IF EXISTS "Public can view public portfolio media" ON storage.objects;

-- Authenticated owner full CRUD within their own {auth.uid()}/ prefix
CREATE POLICY "Owner can upload trading media"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'trading-media'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Owner can view own trading media"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'trading-media'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Owner can update own trading media"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'trading-media'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Owner can delete own trading media"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'trading-media'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Public visitors (anon) can ONLY read files explicitly marked is_public = true in media_files
CREATE POLICY "Public can view public portfolio media"
ON storage.objects FOR SELECT TO anon
USING (
  bucket_id = 'trading-media'
  AND EXISTS (
    SELECT 1
    FROM public.media_files m
    WHERE m.r2_key = name
      AND m.is_public = true
  )
);
