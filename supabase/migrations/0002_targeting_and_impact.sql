-- Phase 1: micro-influencer targeting + impact scoring.
-- Adds ranking fields to businesses, a public Toronto discovery catalog,
-- engagement fields to posts, and a per-business impact view.

-- businesses: add ranking signals ------------------------------------------
alter table public.businesses
  add column if not exists ig_followers integer,
  add column if not exists ig_last_post_at timestamptz,
  add column if not exists runs_ads boolean default false,
  add column if not exists discovery_id uuid;

create index if not exists businesses_discovery_idx on public.businesses(discovery_id);

-- posts: add business link + micro-engagement fields ------------------------
alter table public.posts
  add column if not exists business_id uuid references public.businesses(id) on delete set null,
  add column if not exists link_clicks integer default 0,
  add column if not exists dm_mentions integer default 0;

create index if not exists posts_business_idx on public.posts(business_id);

-- discovery catalog: public-read list of Toronto businesses ----------------
create table if not exists public.discovery_businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  address text,
  city text default 'Toronto',
  instagram text,
  ig_followers integer,
  ig_last_post_at timestamptz,
  runs_ads boolean default false,
  website text,
  google_place_id text,
  created_at timestamptz not null default now()
);
create index if not exists discovery_city_idx on public.discovery_businesses(city);

alter table public.discovery_businesses enable row level security;

drop policy if exists "discovery_public_read" on public.discovery_businesses;
create policy "discovery_public_read" on public.discovery_businesses
  for select using (auth.role() = 'authenticated');

-- pitch score: higher = better target --------------------------------------
-- followers (cap 400) + recency (0-300) + ads (300) -> roughly 0-1000
create or replace function public.pitch_score(
  ig_followers integer,
  ig_last_post_at timestamptz,
  runs_ads boolean
) returns integer
language sql
immutable
as $$
  select
    least(coalesce(ig_followers, 0) / 100, 400)
    + case
        when ig_last_post_at is null then 0
        when ig_last_post_at > now() - interval '7 days' then 300
        when ig_last_post_at > now() - interval '30 days' then 150
        when ig_last_post_at > now() - interval '90 days' then 50
        else 0
      end
    + case when runs_ads then 300 else 0 end
$$;

-- per-business impact: aggregates an owner's posts keyed by business --------
-- impact_score weighs intent signals higher than passive reach.
create or replace view public.business_impact as
select
  p.owner_id,
  p.business_id,
  count(*)::int as post_count,
  coalesce(sum(p.views), 0)::int as total_views,
  coalesce(sum(p.saves), 0)::int as total_saves,
  coalesce(sum(p.link_clicks), 0)::int as total_link_clicks,
  coalesce(sum(p.dm_mentions), 0)::int as total_dm_mentions,
  (
    coalesce(sum(p.views), 0)
    + coalesce(sum(p.saves), 0) * 10
    + coalesce(sum(p.link_clicks), 0) * 20
    + coalesce(sum(p.dm_mentions), 0) * 15
  )::int as impact_score,
  max(p.posted_at) as last_post_at
from public.posts p
where p.business_id is not null
group by p.owner_id, p.business_id;

-- Seed Toronto catalog (idempotent) ----------------------------------------
insert into public.discovery_businesses (name, category, address, instagram, ig_followers, ig_last_post_at, runs_ads)
values
  ('Dineen Coffee', 'coffee', '140 Yonge St, Toronto', 'dineencoffee', 18400, now() - interval '2 days', true),
  ('Boxcar Social', 'coffee', '4 Boulton Ave, Toronto', 'boxcarsocial', 9600, now() - interval '5 days', false),
  ('Sam James Coffee Bar', 'coffee', '297 Harbord St, Toronto', 'samjamescoffeebar', 14200, now() - interval '9 days', false),
  ('Pilot Coffee Roasters', 'coffee', '50 Wagstaff Dr, Toronto', 'pilotcoffee', 22100, now() - interval '1 days', true),
  ('Bang Bang Ice Cream', 'dessert', '93A Ossington Ave, Toronto', 'bangbangicecream', 41200, now() - interval '3 days', true),
  ('Sweet Jesus', 'dessert', '108 John St, Toronto', 'sweetjesusforall', 38900, now() - interval '14 days', true),
  ('Kinton Ramen', 'restaurant', '51 Baldwin St, Toronto', 'kintonramen', 24500, now() - interval '4 days', false),
  ('Figo', 'restaurant', '295 Adelaide St W, Toronto', 'figotoronto', 11200, now() - interval '6 days', true),
  ('Aloette', 'restaurant', '163 Spadina Ave, Toronto', 'aloettetoronto', 8200, now() - interval '12 days', false),
  ('Leña Restaurante', 'restaurant', '176 Yonge St, Toronto', 'lenarestaurante', 7600, now() - interval '22 days', false),
  ('Drake Hotel', 'bar', '1150 Queen St W, Toronto', 'thedrakehotel', 62300, now() - interval '2 days', true),
  ('Bar Raval', 'bar', '505 College St, Toronto', 'thisisbarraval', 15800, now() - interval '8 days', false),
  ('F45 Training King West', 'fitness', '75 Portland St, Toronto', 'f45_kingwest', 3200, now() - interval '3 days', true),
  ('Altea Active Liberty Village', 'fitness', '165 Jefferson Ave, Toronto', 'alteaactive', 12400, now() - interval '5 days', true),
  ('Sweat and Tonic', 'fitness', '104 Yonge St, Toronto', 'sweatandtonic', 9100, now() - interval '6 days', true),
  ('Misfit Studios', 'fitness', '906 Queen St W, Toronto', 'misfitstudios', 5400, now() - interval '18 days', false),
  ('Nomad', 'retail', '819 Queen St W, Toronto', 'nomadshop', 16800, now() - interval '4 days', true),
  ('Easy Tiger Goods', 'retail', '1140 Queen St E, Toronto', 'easytigergoods', 6200, now() - interval '11 days', false),
  ('Oddseoul', 'restaurant', '90 Ossington Ave, Toronto', 'oddseoul', 10300, now() - interval '7 days', false),
  ('Rose City Kitchen', 'restaurant', '601 King St W, Toronto', 'rosecitykitchen', 4100, now() - interval '40 days', false)
on conflict do nothing;
