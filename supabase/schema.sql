-- ============================================================================
-- Portfolio Backend Schema for Supabase (PostgreSQL)
-- Run this script in: Supabase Dashboard -> SQL Editor -> New Query
-- Safe to re-run (uses IF NOT EXISTS / DROP POLICY IF EXISTS).
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Profiles (extends auth.users with role for owner-only inbox access)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique not null,
  full_name text,
  role text not null default 'visitor' check (role in ('visitor', 'owner')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Helper: checks whether the current signed-in user has the owner role
create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'owner'
  );
$$;

-- Helper: auto-create profile on signup; assign 'owner' strictly to the portfolio owner email
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  assigned_role text := 'visitor';
begin
  if lower(coalesce(new.email, '')) = 'neeleshpaira@gmail.com' then
    assigned_role := 'owner';
  end if;

  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    assigned_role
  )
  on conflict (id) do update
    set email = excluded.email,
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for any accounts created before this script was run
insert into public.profiles (id, email, full_name, role)
select
  u.id,
  lower(u.email),
  coalesce(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)),
  case
    when lower(coalesce(u.email, '')) = 'neeleshpaira@gmail.com' then 'owner'
    else 'visitor'
  end
from auth.users u
where u.email is not null
on conflict (id) do update
  set role = case
    when lower(excluded.email) = 'neeleshpaira@gmail.com' then 'owner'
    else public.profiles.role
  end,
  updated_at = now();

-- RLS: Users can only read/update their own profile and cannot escalate their role
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_update_own_safe" on public.profiles;
create policy "profiles_update_own_safe"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- ----------------------------------------------------------------------------
-- 2. Projects (publicly readable portfolio showcase, owner-managed writes)
-- ----------------------------------------------------------------------------
create table if not exists public.projects (
  id text primary key check (id ~ '^[a-z0-9-]+$' and char_length(id) <= 64),
  index_label text not null check (char_length(index_label) between 1 and 8),
  title text not null check (char_length(title) between 1 and 120),
  subtitle text not null check (char_length(subtitle) between 1 and 240),
  status text not null check (char_length(status) between 1 and 60),
  year text not null check (year ~ '^[0-9]{4}$'),
  category text not null check (category in ('Hackathon', 'Web & Systems')),
  context text not null check (char_length(context) between 1 and 80),
  artwork_variant text not null check (artwork_variant in ('auction', 'portfolio', 'metrology')),
  image_alt text not null check (char_length(image_alt) between 1 and 300),
  live_url text check (
    live_url is null
    or live_url ~ '^https?://[^\s/$.?#].[^\s]*$'
  ),
  summary text not null check (char_length(summary) between 1 and 1000),
  explored text not null check (char_length(explored) between 1 and 1000),
  approach text not null check (char_length(approach) between 1 and 1000),
  takeaways text not null check (char_length(takeaways) between 1 and 1000),
  focus_areas text[] not null default '{}',
  tools text[] not null default '{}',
  highlights jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_published_order_idx
  on public.projects (is_published, sort_order asc);

alter table public.projects enable row level security;

drop policy if exists "projects_public_read" on public.projects;
create policy "projects_public_read"
  on public.projects for select
  to anon, authenticated
  using (is_published = true or public.is_owner());

drop policy if exists "projects_owner_insert" on public.projects;
create policy "projects_owner_insert"
  on public.projects for insert
  to authenticated
  with check (public.is_owner());

drop policy if exists "projects_owner_update" on public.projects;
create policy "projects_owner_update"
  on public.projects for update
  to authenticated
  using (public.is_owner())
  with check (public.is_owner());

drop policy if exists "projects_owner_delete" on public.projects;
create policy "projects_owner_delete"
  on public.projects for delete
  to authenticated
  using (public.is_owner());

-- Seed portfolio projects (idempotent upsert)
delete from public.projects
where id in ('auction-hackathon', 'personal-portfolio');

insert into public.projects (
  id, index_label, title, subtitle, status, year, category, context,
  artwork_variant, image_alt, live_url, summary, explored, approach, takeaways,
  focus_areas, tools, highlights, sort_order, is_published
) values
(
  'sih-legal-metrology',
  '01',
  'Legal Metrology Verification',
  'Smart India Hackathon project for online verification workflows',
  'Live · Built',
  '2026',
  'Web & Systems',
  'Smart India Hackathon',
  'metrology',
  'Clean geometric balance line and verification grid motif illustrating legal metrology verification',
  'https://lmovs.vercel.app/',
  'Built for a Smart India Hackathon problem statement focused on modernizing Legal Metrology verification processes through structured online workflows.',
  'How digital submission, record tracking, and clear status verification flows can reduce manual friction inside public compliance systems.',
  'Mapped out the core verification steps and user roles involved, then built and deployed a working web interface at lmovs.vercel.app to make the workflow tangible and testable.',
  'Built stronger appreciation for practical software engineering focused on real civic workflows, clarity of data states, and structured system design.',
  array['Workflow Analysis', 'Civic Tech Research', 'Verification Architecture', 'Web Implementation'],
  array['Web Application', 'Process Mapping', 'Online Verification'],
  '[{"label":"Status","value":"Live Demo"},{"label":"Initiative","value":"SIH Problem"},{"label":"Domain","value":"Online Systems"}]'::jsonb,
  1,
  true
)
on conflict (id) do update set
  index_label = excluded.index_label,
  title = excluded.title,
  subtitle = excluded.subtitle,
  status = excluded.status,
  year = excluded.year,
  category = excluded.category,
  context = excluded.context,
  artwork_variant = excluded.artwork_variant,
  image_alt = excluded.image_alt,
  live_url = excluded.live_url,
  summary = excluded.summary,
  explored = excluded.explored,
  approach = excluded.approach,
  takeaways = excluded.takeaways,
  focus_areas = excluded.focus_areas,
  tools = excluded.tools,
  highlights = excluded.highlights,
  sort_order = excluded.sort_order,
  updated_at = now();

-- ----------------------------------------------------------------------------
-- 3. Contact Messages (public write-only submit, strictly owner-only read/manage)
-- ----------------------------------------------------------------------------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null check (char_length(btrim(sender_name)) between 1 and 100),
  sender_email text not null check (
    char_length(sender_email) between 5 and 254
    and sender_email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'
  ),
  scope text not null check (scope in ('Hackathon Team', 'Project Collab', 'Open Source', 'Just Say Hi')),
  message text not null check (char_length(btrim(message)) between 12 and 2500),
  attachment_path text check (
    attachment_path is null
    or (char_length(attachment_path) <= 255 and attachment_path !~ '\.\.')
  ),
  attachment_name text check (
    attachment_name is null
    or char_length(attachment_name) <= 120
  ),
  status text not null default 'new' check (status in ('new', 'read', 'archived')),
  created_at timestamptz not null default now()
);

create index if not exists contact_messages_status_created_idx
  on public.contact_messages (status, created_at desc);

alter table public.contact_messages enable row level security;

-- Anyone (visitor or authenticated) can submit a NEW message — never read others' messages
drop policy if exists "contact_messages_public_insert" on public.contact_messages;
create policy "contact_messages_public_insert"
  on public.contact_messages for insert
  to anon, authenticated
  with check (status = 'new');

drop policy if exists "contact_messages_owner_select" on public.contact_messages;
create policy "contact_messages_owner_select"
  on public.contact_messages for select
  to authenticated
  using (public.is_owner());

drop policy if exists "contact_messages_owner_update" on public.contact_messages;
create policy "contact_messages_owner_update"
  on public.contact_messages for update
  to authenticated
  using (public.is_owner())
  with check (public.is_owner());

drop policy if exists "contact_messages_owner_delete" on public.contact_messages;
create policy "contact_messages_owner_delete"
  on public.contact_messages for delete
  to authenticated
  using (public.is_owner());

-- ----------------------------------------------------------------------------
-- 4. Project Bookmarks (per-user saved projects synced via Supabase Auth)
-- ----------------------------------------------------------------------------
create table if not exists public.project_bookmarks (
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id text not null references public.projects (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, project_id)
);

create index if not exists project_bookmarks_user_idx
  on public.project_bookmarks (user_id);

alter table public.project_bookmarks enable row level security;

drop policy if exists "bookmarks_select_own" on public.project_bookmarks;
create policy "bookmarks_select_own"
  on public.project_bookmarks for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "bookmarks_insert_own" on public.project_bookmarks;
create policy "bookmarks_insert_own"
  on public.project_bookmarks for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "bookmarks_delete_own" on public.project_bookmarks;
create policy "bookmarks_delete_own"
  on public.project_bookmarks for delete
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 5. Supabase Storage Bucket for Optional Contact Attachments (Private)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'contact-attachments',
  'contact-attachments',
  false,
  5242880, -- 5 MB
  array['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];

drop policy if exists "contact_attachments_public_upload" on storage.objects;
create policy "contact_attachments_public_upload"
  on storage.objects for insert
  to anon, authenticated
  with check (
    bucket_id = 'contact-attachments'
    and (storage.foldername(name))[1] = 'submissions'
    and name !~ '\.\.'
    and char_length(name) <= 255
  );

drop policy if exists "contact_attachments_owner_read" on storage.objects;
create policy "contact_attachments_owner_read"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'contact-attachments' and public.is_owner());

drop policy if exists "contact_attachments_owner_delete" on storage.objects;
create policy "contact_attachments_owner_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'contact-attachments' and public.is_owner());

-- ----------------------------------------------------------------------------
-- 6. Automatic updated_at triggers
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists set_projects_updated_at on public.projects;
create trigger set_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();
