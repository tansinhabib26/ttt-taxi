-- TTT TAXI: multi-tenant schema for Supabase (Postgres).
-- Every taxi company is a tenant. Row level security keeps each company's
-- drivers, trips and riders separate. State changes go through functions so
-- that riders and drivers can only make the moves their role allows.


-- ---------------------------------------------------------------- tables
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 120),
  business_id text not null check (business_id ~ '^\d{7}-\d$'),   -- Y-tunnus, e.g. 1234567-8
  transport_licence text not null check (length(trim(transport_licence)) between 2 and 40), -- Traficom
  join_code text not null unique default upper(substr(md5(random()::text), 1, 6)),
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  company_id uuid references public.companies on delete cascade,
  role text not null default 'rider' check (role in ('rider', 'driver', 'dispatcher', 'admin')),
  full_name text not null default '' check (length(full_name) <= 120),
  created_at timestamptz not null default now()
);

create table public.drivers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies on delete cascade,
  profile_id uuid unique references public.profiles on delete set null,
  name text not null check (length(trim(name)) between 2 and 120),
  licence text not null check (length(trim(licence)) between 2 and 40), -- taxi driver's licence (ajolupa)
  licence_expiry date not null,
  rating numeric(3,2) not null default 5,
  status text not null default 'offline' check (status in ('offline', 'available', 'busy')),
  lat double precision not null default 60.1699,
  lng double precision not null default 24.9384,
  vehicle_model text not null check (length(trim(vehicle_model)) between 2 and 80),
  plate text not null check (plate ~ '^[A-ZÅÄÖ]{1,3}-[0-9]{1,3}$'),   -- Finnish plate, e.g. ABC-123
  cls text not null check (cls in ('standard', 'estate', 'van', 'electric')),
  seats int not null default 4,
  taximeter boolean not null default true,
  earnings_today numeric(10,2) not null default 0,
  trips_today int not null default 0,
  updated_at timestamptz not null default now()
);

-- Kept apart from drivers so riders (who can read drivers) never see codes.
create table public.driver_invites (
  driver_id uuid primary key references public.drivers on delete cascade,
  company_id uuid not null references public.companies on delete cascade,
  code text not null unique default upper(substr(md5(random()::text), 1, 8))
);

create or replace function public.make_invite() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into driver_invites (driver_id, company_id) values (new.id, new.company_id);
  return new;
end $$;

create trigger on_driver_created after insert on public.drivers
  for each row execute function public.make_invite();

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  short_id text not null default 'T-' || upper(substr(md5(random()::text), 1, 5)),
  company_id uuid not null references public.companies on delete cascade,
  -- Kept nullable: when a rider deletes their account the trip stays for bookkeeping, anonymised.
  rider_id uuid references public.profiles on delete set null,
  pickup jsonb not null check (jsonb_typeof(pickup->'pos') = 'array'),
  dropoff jsonb not null check (jsonb_typeof(dropoff->'pos') = 'array'),
  cls text not null check (cls in ('standard', 'estate', 'van', 'electric')),
  payment text not null check (payment in ('card', 'mobilepay', 'applepay', 'googlepay')),
  quote jsonb not null,               -- fixed price shown before the ride; never changes
  route jsonb not null check (jsonb_typeof(route) = 'array'),
  status text not null default 'requested'
    check (status in ('requested', 'offered', 'accepted', 'arrived', 'in_progress', 'completed', 'cancelled')),
  driver_id uuid references public.drivers on delete set null,
  declined_by uuid[] not null default '{}',
  offer_expires_at timestamptz,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index on public.trips (company_id, created_at desc);
create index on public.drivers (company_id, status);

-- ---------------------------------------------------------------- price guard
-- The browser calculates the fixed price, but a rider could send any number.
-- Reject quotes below the minimum fare or far below a straight-line estimate.
create or replace function public.km_between(a jsonb, b jsonb) returns double precision
language sql immutable as $$
  select 2 * 6371 * asin(sqrt(
    sin(radians(((b->>0)::float - (a->>0)::float) / 2)) ^ 2 +
    cos(radians((a->>0)::float)) * cos(radians((b->>0)::float)) *
    sin(radians(((b->>1)::float - (a->>1)::float) / 2)) ^ 2))
$$;

create or replace function public.check_trip_price() returns trigger
language plpgsql as $$
declare total numeric := (new.quote->>'total')::numeric; floor_price numeric;
begin
  floor_price := greatest(9.9, (6.9 + km_between(new.pickup->'pos', new.dropoff->'pos') * 1.6) * 0.8);
  if total is null or total < floor_price then
    raise exception 'price % is below the allowed minimum %', total, round(floor_price, 2);
  end if;
  return new;
end $$;

create trigger trips_check_price before insert on public.trips
  for each row execute function public.check_trip_price();

-- ---------------------------------------------------------------- helpers
create or replace function public.my_company() returns uuid
language sql stable security definer set search_path = public as $$
  select company_id from profiles where id = auth.uid()
$$;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid()
$$;

create or replace function public.my_driver() returns uuid
language sql stable security definer set search_path = public as $$
  select id from drivers where profile_id = auth.uid()
$$;

-- A profile row for every new user.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- RLS
alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.drivers enable row level security;
alter table public.trips enable row level security;
alter table public.driver_invites enable row level security;

create policy "staff read invites" on public.driver_invites
  for select using (company_id = my_company() and my_role() in ('dispatcher', 'admin'));

create policy "members read their company" on public.companies
  for select using (id = my_company());
create policy "admins update their company" on public.companies
  for update using (id = my_company() and my_role() = 'admin');

create policy "read own profile or company staff" on public.profiles
  for select using (id = auth.uid() or (company_id = my_company() and my_role() in ('dispatcher', 'admin')));
create policy "update own name" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid() and role = my_role() and company_id is not distinct from my_company());

create policy "company members read drivers" on public.drivers
  for select using (company_id = my_company());
create policy "staff manage drivers" on public.drivers
  for all using (company_id = my_company() and my_role() in ('dispatcher', 'admin'))
  with check (company_id = my_company() and my_role() in ('dispatcher', 'admin'));

create policy "riders read own trips, staff read company trips" on public.trips
  for select using (
    rider_id = auth.uid()
    or (company_id = my_company() and my_role() in ('dispatcher', 'admin'))
    or driver_id = my_driver()
  );
create policy "riders create trips" on public.trips
  for insert with check (
    rider_id = auth.uid() and company_id = my_company() and status = 'requested' and driver_id is null
  );

-- ---------------------------------------------------------------- onboarding
create or replace function public.create_company(p_name text, p_business_id text, p_transport_licence text)
returns uuid language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  if (select company_id from profiles where id = auth.uid()) is not null then
    raise exception 'already in a company';
  end if;
  insert into companies (name, business_id, transport_licence) values (p_name, p_business_id, p_transport_licence)
    returning id into cid;
  update profiles set company_id = cid, role = 'admin' where id = auth.uid();
  return cid;
end $$;

create or replace function public.join_as_rider(p_join_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  select id into cid from companies where join_code = upper(p_join_code);
  if cid is null then raise exception 'unknown company code'; end if;
  update profiles set company_id = cid, role = 'rider' where id = auth.uid() and company_id is null;
  return cid;
end $$;

create or replace function public.claim_driver(p_invite_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare d drivers;
begin
  select drivers.* into d from driver_invites i join drivers on drivers.id = i.driver_id
   where i.code = upper(p_invite_code) and drivers.profile_id is null;
  if d.id is null then raise exception 'unknown or used invite code'; end if;
  update drivers set profile_id = auth.uid() where id = d.id;
  delete from driver_invites where driver_id = d.id;
  update profiles set company_id = d.company_id, role = 'driver' where id = auth.uid();
  return d.id;
end $$;

-- ---------------------------------------------------------------- dispatch
create or replace function public.can_serve(vehicle text, requested text) returns boolean
language sql immutable as $$
  select case requested
    when 'standard' then true
    when 'estate' then vehicle in ('estate', 'van')
    else vehicle = requested end
$$;

-- Offer the trip to the nearest free driver who can serve it and has not declined.
create or replace function public.dispatch_trip(p_trip uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare t trips; d uuid;
begin
  select * into t from trips where id = p_trip for update;
  if t.id is null or t.company_id <> my_company() then raise exception 'not found'; end if;
  if t.status = 'offered' and t.offer_expires_at < now() then
    update trips set declined_by = declined_by || driver_id where id = t.id;
    t.declined_by := t.declined_by || t.driver_id;
  elsif t.status <> 'requested' then
    return t.driver_id;
  end if;
  select id into d from drivers
   where company_id = t.company_id and status = 'available' and can_serve(cls, t.cls)
     and not (id = any(t.declined_by))
   order by (lat - (t.pickup->'pos'->>0)::float) ^ 2 + ((lng - (t.pickup->'pos'->>1)::float) * 0.5) ^ 2
   limit 1;
  update trips set
    status = case when d is null then 'requested' else 'offered' end,
    driver_id = d,
    offer_expires_at = case when d is null then null else now() + interval '15 seconds' end
  where id = t.id;
  return d;
end $$;

create or replace function public.respond_offer(p_trip uuid, p_accept boolean, p_approach jsonb default null)
returns void language plpgsql security definer set search_path = public as $$
declare t trips; me uuid := my_driver();
begin
  select * into t from trips where id = p_trip for update;
  if t.driver_id is distinct from me or t.status <> 'offered' then raise exception 'no such offer'; end if;
  if p_accept then
    update trips set status = 'accepted', offer_expires_at = null where id = t.id;
    update drivers set status = 'busy' where id = me;
  else
    update trips set status = 'requested', driver_id = null, offer_expires_at = null,
      declined_by = declined_by || me where id = t.id;
    perform dispatch_trip(t.id);
  end if;
end $$;

create or replace function public.advance_trip(p_trip uuid, p_to text)
returns void language plpgsql security definer set search_path = public as $$
declare t trips; me uuid := my_driver();
begin
  select * into t from trips where id = p_trip for update;
  if t.driver_id is distinct from me then raise exception 'not your trip'; end if;
  if not ((t.status = 'accepted' and p_to = 'arrived') or (t.status = 'arrived' and p_to = 'in_progress')
          or (t.status = 'in_progress' and p_to = 'completed')) then
    raise exception 'invalid move % -> %', t.status, p_to;
  end if;
  update trips set status = p_to, completed_at = case when p_to = 'completed' then now() end where id = t.id;
  if p_to = 'completed' then
    update drivers set status = 'available',
      earnings_today = earnings_today + (t.quote->>'total')::numeric, trips_today = trips_today + 1,
      lat = (t.dropoff->'pos'->>0)::float, lng = (t.dropoff->'pos'->>1)::float
    where id = me;
  end if;
end $$;

create or replace function public.cancel_trip(p_trip uuid)
returns void language plpgsql security definer set search_path = public as $$
declare t trips;
begin
  select * into t from trips where id = p_trip for update;
  if t.rider_id <> auth.uid() and not (t.company_id = my_company() and my_role() in ('dispatcher', 'admin')) then
    raise exception 'not allowed';
  end if;
  if t.status in ('in_progress', 'completed', 'cancelled') then raise exception 'cannot cancel now'; end if;
  update trips set status = 'cancelled', offer_expires_at = null where id = t.id;
  if t.status in ('accepted', 'arrived') then update drivers set status = 'available' where id = t.driver_id; end if;
end $$;

-- Drivers set their own availability and position; nothing else on their row.
create or replace function public.set_my_status(p_status text, p_lat double precision default null, p_lng double precision default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_status not in ('offline', 'available') then raise exception 'bad status'; end if;
  update drivers set
    status = case when status = 'busy' then status else p_status end,
    lat = coalesce(p_lat, lat), lng = coalesce(p_lng, lng), updated_at = now()
  where id = my_driver();
end $$;

-- ---------------------------------------------------------------- GDPR
-- Right of access: everything stored about the caller, as JSON.
create or replace function public.export_my_data() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'exported_at', now(),
    'profile', (select to_jsonb(p) from profiles p where p.id = auth.uid()),
    'company', (select jsonb_build_object('name', c.name) from companies c where c.id = my_company()),
    'driver', (select to_jsonb(d) - 'company_id' from drivers d where d.profile_id = auth.uid()),
    'trips', coalesce((select jsonb_agg(to_jsonb(t) - 'route' order by t.created_at)
                       from trips t where t.rider_id = auth.uid()), '[]'::jsonb)
  )
$$;

-- Right to erasure: removes the login and profile. Trips stay without the rider
-- link, because Finnish bookkeeping law requires keeping sales records.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if exists (select 1 from trips where rider_id = auth.uid() and status in ('requested', 'offered', 'accepted', 'arrived', 'in_progress')) then
    raise exception 'finish or cancel your active ride first';
  end if;
  update drivers set status = 'offline' where profile_id = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;

-- ---------------------------------------------------------------- realtime
alter publication supabase_realtime add table public.trips, public.drivers;
