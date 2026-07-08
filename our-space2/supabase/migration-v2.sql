-- ============================================================================
--  Our Space — v1 → v2 migration
--  Run this ONCE in the Supabase SQL Editor of your EXISTING project to add
--  the new features (event owners, custom shopping categories, profile
--  pictures, and the photo gallery).
--
--  It only ADDS things — none of your existing events, meals, notes, lists,
--  goals or savings are touched or deleted. Safe to run more than once.
-- ============================================================================

-- ---- Profile pictures ------------------------------------------------------
alter table public.profiles
  add column if not exists avatar_path text;

-- ---- Calendar: whose schedule ('kinga' | 'david' | 'both') -----------------
alter table public.events
  add column if not exists owner text not null default 'both';

-- ---- Shopping: user-created categories -------------------------------------
create table if not exists public.shopping_categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  color      text not null default '#66625b',
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now()
);

alter table public.shopping_items
  add column if not exists category_id uuid
  references public.shopping_categories (id) on delete set null;
-- (The old text `category` column, if present, is simply ignored from now on.)

-- ---- Gallery (photo albums) ------------------------------------------------
create table if not exists public.gallery_albums (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text,
  created_by  uuid references auth.users (id) default auth.uid(),
  created_at  timestamptz not null default now()
);

create table if not exists public.gallery_photos (
  id         uuid primary key default gen_random_uuid(),
  album_id   uuid not null references public.gallery_albums (id) on delete cascade,
  path       text not null,
  created_at timestamptz not null default now()
);

-- ---- Row Level Security for the new shared tables --------------------------
do $$
declare
  t text;
  shared text[] := array['shopping_categories','gallery_albums','gallery_photos'];
begin
  foreach t in array shared loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated;', t);
    execute format('drop policy if exists "shared_all" on public.%I;', t);
    execute format(
      'create policy "shared_all" on public.%I for all to authenticated using (true) with check (true);',
      t
    );
  end loop;
end $$;

-- ---- Realtime for the new tables -------------------------------------------
do $$
declare
  t text;
  tables text[] := array['shopping_categories','gallery_albums','gallery_photos'];
begin
  foreach t in array tables loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I;', t);
    end if;
  end loop;
end $$;

-- ---- New storage buckets: gallery photos + profile pictures ----------------
insert into storage.buckets (id, name, public) values
  ('gallery-photos', 'gallery-photos', true),
  ('avatars', 'avatars', true)
on conflict (id) do nothing;

do $$
declare
  b text;
  buckets text[] := array['gallery-photos','avatars'];
begin
  foreach b in array buckets loop
    execute format('drop policy if exists "%s_read" on storage.objects;', b);
    execute format(
      'create policy "%s_read" on storage.objects for select to public using (bucket_id = %L);',
      b, b
    );
    execute format('drop policy if exists "%s_insert" on storage.objects;', b);
    execute format(
      'create policy "%s_insert" on storage.objects for insert to authenticated with check (bucket_id = %L);',
      b, b
    );
    execute format('drop policy if exists "%s_delete" on storage.objects;', b);
    execute format(
      'create policy "%s_delete" on storage.objects for delete to authenticated using (bucket_id = %L);',
      b, b
    );
  end loop;
end $$;

-- Done 🎉  Your live site is ready for the v2 features.
