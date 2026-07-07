-- ============================================================================
--  Our Space — full database setup
--  Paste this whole file into the Supabase SQL Editor and press "Run".
--  Safe to run more than once.
-- ============================================================================

-- ---- Profiles (one row per person, created automatically on sign-up) -------
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null default '',
  color      text not null default 'kinga',
  created_at timestamptz not null default now()
);

-- Auto-create a profile whenever a new auth user is added.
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
  color       text,
  created_by  uuid references auth.users (id) default auth.uid(),
  created_at  timestamptz not null default now()
);

-- ---- Shopping list ---------------------------------------------------------
create table if not exists public.shopping_items (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  category   text not null default 'other',
  quantity   text,
  is_done    boolean not null default false,
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now()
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

-- ============================================================================
--  Row Level Security
--  Both partners fully share everything, so authenticated users can read and
--  write all rows. Nobody who isn't signed in can touch anything.
-- ============================================================================
do $$
declare
  t text;
  shared text[] := array[
    'couple','events','shopping_items','meals','meal_photos',
    'notes','goals','savings_goals'
  ];
begin
  -- Shared tables: any signed-in partner can do everything.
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
    'profiles','couple','events','shopping_items','meals','meal_photos',
    'notes','goals','savings_goals'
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
--  Storage — bucket for meal photos (public read, signed-in write)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('meal-photos', 'meal-photos', true)
on conflict (id) do nothing;

drop policy if exists "meal_photos_read" on storage.objects;
create policy "meal_photos_read" on storage.objects
  for select to public using (bucket_id = 'meal-photos');

drop policy if exists "meal_photos_insert" on storage.objects;
create policy "meal_photos_insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'meal-photos');

drop policy if exists "meal_photos_delete" on storage.objects;
create policy "meal_photos_delete" on storage.objects
  for delete to authenticated using (bucket_id = 'meal-photos');

-- Done 🎉
