-- ============================================================================
--  Our Space (v2) — full database setup
--  Paste this whole file into the Supabase SQL Editor and press "Run".
--  Safe to run more than once. Use this for a brand-new project.
--  (If you already ran the v1 schema on a live project, run migration-v2.sql
--   instead — it only adds the new bits and keeps your existing data.)
-- ============================================================================

-- ---- Profiles (one row per person, created automatically on sign-up) -------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  name        text not null default '',
  color       text not null default 'kinga',
  avatar_path text,
  created_at  timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  existing int;
begin
  select count(*) into existing from public.profiles;
  insert into public.profiles (id, name, color)
  values (
    new.id,
    initcap(split_part(new.email, '@', 1)),
    case when existing = 0 then 'kinga' else 'david' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---- Shared couple settings (single row) -----------------------------------
create table if not exists public.couple (
  id          int primary key default 1,
  anniversary date,
  love_note   text,
  updated_at  timestamptz default now(),
  constraint couple_singleton check (id = 1)
);
insert into public.couple (id) values (1) on conflict (id) do nothing;

-- ---- Calendar --------------------------------------------------------------
create table if not exists public.events (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text,
  location    text,
  start_at    timestamptz not null,
  end_at      timestamptz,
  all_day     boolean not null default false,
  owner       text not null default 'both',   -- 'kinga' | 'david' | 'both'
  created_by  uuid references auth.users (id) default auth.uid(),
  created_at  timestamptz not null default now()
);

-- ---- Shopping list (custom, user-created categories) -----------------------
create table if not exists public.shopping_categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  color      text not null default '#66625b',
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists public.shopping_items (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  category_id uuid references public.shopping_categories (id) on delete set null,
  quantity    text,
  is_done     boolean not null default false,
  created_by  uuid references auth.users (id) default auth.uid(),
  created_at  timestamptz not null default now()
);

-- ---- Meals (cookbook) ------------------------------------------------------
create table if not exists public.meals (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text,
  rating      int,
  cooked_on   date,
  created_by  uuid references auth.users (id) default auth.uid(),
  created_at  timestamptz not null default now()
);

create table if not exists public.meal_photos (
  id         uuid primary key default gen_random_uuid(),
  meal_id    uuid not null references public.meals (id) on delete cascade,
  path       text not null,
  created_at timestamptz not null default now()
);

-- ---- Notes -----------------------------------------------------------------
create table if not exists public.notes (
  id         uuid primary key default gen_random_uuid(),
  title      text,
  body       text not null default '',
  pinned     boolean not null default false,
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---- Goals / plans / ideas / date ideas ------------------------------------
create table if not exists public.goals (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  detail      text,
  type        text not null default 'goal',
  status      text not null default 'open',
  target_date date,
  created_by  uuid references auth.users (id) default auth.uid(),
  created_at  timestamptz not null default now()
);

-- ---- Savings goals ---------------------------------------------------------
create table if not exists public.savings_goals (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  target_amount numeric not null default 0,
  saved_amount  numeric not null default 0,
  currency      text not null default 'Ft',
  created_by    uuid references auth.users (id) default auth.uid(),
  created_at    timestamptz not null default now()
);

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

-- ============================================================================
--  Row Level Security — both partners fully share everything.
-- ============================================================================
do $$
declare
  t text;
  shared text[] := array[
    'couple','events','shopping_categories','shopping_items','meals',
    'meal_photos','notes','goals','savings_goals','gallery_albums','gallery_photos'
  ];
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

  -- Profiles: everyone can read; you can only edit your own.
  alter table public.profiles enable row level security;
  grant select, insert, update on public.profiles to authenticated;
  drop policy if exists "profiles_read" on public.profiles;
  create policy "profiles_read" on public.profiles
    for select to authenticated using (true);
  drop policy if exists "profiles_update_own" on public.profiles;
  create policy "profiles_update_own" on public.profiles
    for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
end $$;

-- ============================================================================
--  Realtime — so both phones update live
-- ============================================================================
do $$
declare
  t text;
  tables text[] := array[
    'profiles','couple','events','shopping_categories','shopping_items','meals',
    'meal_photos','notes','goals','savings_goals','gallery_albums','gallery_photos'
  ];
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

-- ============================================================================
--  Storage — buckets for meal photos, gallery photos, and profile pictures
-- ============================================================================
insert into storage.buckets (id, name, public) values
  ('meal-photos', 'meal-photos', true),
  ('gallery-photos', 'gallery-photos', true),
  ('avatars', 'avatars', true)
on conflict (id) do nothing;

do $$
declare
  b text;
  buckets text[] := array['meal-photos','gallery-photos','avatars'];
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

-- Done 🎉
