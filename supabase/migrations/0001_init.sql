-- Phase 0: core schema + RLS for influencer ROI tracker.
-- Every table is owner-scoped via auth.uid().

create extension if not exists "pgcrypto";

-- profiles -------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text,
  display_name text,
  city text default 'Toronto',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- businesses (discovery seed) -----------------------------------------------
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text,
  website text,
  instagram text,
  address text,
  city text default 'Toronto',
  google_place_id text,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists businesses_owner_idx on public.businesses(owner_id);
create index if not exists businesses_place_idx on public.businesses(google_place_id);

-- posts ---------------------------------------------------------------------
create type public.post_platform as enum ('instagram', 'tiktok', 'youtube', 'other');

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  platform public.post_platform not null default 'instagram',
  url text,
  caption text,
  posted_at timestamptz,
  views integer default 0,
  likes integer default 0,
  comments integer default 0,
  saves integer default 0,
  deal_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists posts_owner_idx on public.posts(owner_id);
create index if not exists posts_posted_at_idx on public.posts(posted_at desc);

-- deals ---------------------------------------------------------------------
create type public.deal_status as enum ('pitched', 'negotiating', 'active', 'completed', 'lost');

create table if not exists public.deals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid references public.businesses(id) on delete set null,
  title text not null,
  status public.deal_status not null default 'pitched',
  fee_cents integer default 0,
  currency text default 'CAD',
  deliverables text,
  starts_on date,
  ends_on date,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists deals_owner_idx on public.deals(owner_id);
create index if not exists deals_status_idx on public.deals(status);

alter table public.posts
  add constraint posts_deal_fk
  foreign key (deal_id) references public.deals(id) on delete set null;

-- pitches -------------------------------------------------------------------
create type public.pitch_status as enum ('draft', 'sent', 'replied', 'booked', 'passed');

create table if not exists public.pitches (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid references public.businesses(id) on delete set null,
  subject text,
  body text,
  status public.pitch_status not null default 'draft',
  sent_at timestamptz,
  replied_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists pitches_owner_idx on public.pitches(owner_id);
create index if not exists pitches_status_idx on public.pitches(status);

-- Row Level Security --------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.posts enable row level security;
alter table public.deals enable row level security;
alter table public.pitches enable row level security;

-- profiles: each user owns their row
create policy "profiles_self_select" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_self_insert" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_self_update" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- generic owner-scoped policies
create policy "businesses_owner_all" on public.businesses
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "posts_owner_all" on public.posts
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "deals_owner_all" on public.deals
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "pitches_owner_all" on public.pitches
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- auto-create a profile on signup ------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, split_part(new.email, '@', 1))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
