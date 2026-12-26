-- MAISON reservations.
-- Paste this whole file into Supabase > SQL Editor and press Run. It is safe to run only once.
--
-- Security model: nobody can reach these tables from a browser. Row Level Security is on with no
-- policies, and every function below may be called only with the server's secret key.

create extension if not exists btree_gist with schema extensions;
set search_path = public, extensions;

-- ---------------------------------------------------------------- Tables

create table public.restaurant_settings (
  id boolean primary key default true check (id),
  timezone text not null default 'Asia/Kolkata',
  seating_minutes integer not null default 120 check (seating_minutes between 30 and 360),
  booking_window_days integer not null default 60,
  slots time[] not null
);

insert into public.restaurant_settings (slots)
values (array['17:30','18:00','18:30','19:00','19:30','20:00','20:30','21:00']::time[]);

create table public.restaurant_tables (
  id text primary key check (id ~ '^T[0-9]{2}$'),
  area text not null,
  seats smallint not null check (seats between 1 and 20),
  min_guests smallint not null default 1 check (min_guests between 1 and seats),
  -- Staff can take a table out of service (shown grey on the plan).
  active boolean not null default true
);

-- Keep this list the same as TABLES in lib/reservations/layout.ts.
insert into public.restaurant_tables (id, area, seats, min_guests) values
  ('T01','window',2,1), ('T02','window',2,1), ('T03','window',4,2), ('T04','window',2,1), ('T05','window',2,1),
  ('T06','main',4,2), ('T07','main',4,2), ('T08','main',4,2), ('T09','main',4,2),
  ('T10','main',4,2), ('T11','main',6,3), ('T12','main',4,2),
  ('T13','romantic',2,1), ('T14','romantic',2,1), ('T15','romantic',2,1), ('T16','romantic',2,1),
  ('T17','family',6,3), ('T18','family',8,5), ('T19','family',6,3),
  ('T20','private',10,6),
  ('T21','bar',2,1), ('T22','bar',2,1);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  table_id text not null references public.restaurant_tables (id),
  guest_name text not null check (char_length(guest_name) between 2 and 80),
  email text not null check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text not null check (phone ~ '^[0-9+() .-]{7,20}$'),
  guests smallint not null check (guests between 1 and 20),
  special_requests text not null default '' check (char_length(special_requests) <= 500),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  status text not null default 'confirmed' check (status in ('confirmed','seated','completed','no_show','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- The guarantee against double bookings. Postgres itself refuses two live reservations
  -- whose times overlap on the same table, even if both arrive at the same instant.
  constraint reservations_no_overlap exclude using gist (
    table_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status in ('confirmed','seated'))
);

create index reservations_starts_at_idx on public.reservations (starts_at);
create index reservations_email_idx on public.reservations (lower(email));

-- People allowed into /admin. Being able to sign in is not enough; they must be listed here.
create table public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.restaurant_settings enable row level security;
alter table public.restaurant_tables enable row level security;
alter table public.reservations enable row level security;
alter table public.staff enable row level security;

-- ---------------------------------------------------------------- Functions
-- Errors are raised as short codes (for example TABLE_TAKEN) that the website turns into sentences.

-- Turns a local date and time into the period a table is held, refusing anything not bookable.
create function public.reservation_period(p_date date, p_time time)
returns tstzrange language plpgsql stable set search_path = public, extensions as $$
declare
  s public.restaurant_settings;
  v_start timestamptz;
begin
  select * into s from public.restaurant_settings;
  if p_date is null or p_time is null or not (p_time = any (s.slots)) then
    raise exception 'INVALID_TIME';
  end if;
  v_start := (p_date + p_time) at time zone s.timezone;
  if v_start <= now() then raise exception 'IN_THE_PAST'; end if;
  if p_date > (now() at time zone s.timezone)::date + s.booking_window_days then
    raise exception 'TOO_FAR_AHEAD';
  end if;
  return tstzrange(v_start, v_start + make_interval(mins => s.seating_minutes), '[)');
end $$;

-- What the public may know about a reservation, in the restaurant's own time.
create function public.reservation_json(r public.reservations)
returns jsonb language sql stable set search_path = public, extensions as $$
  select jsonb_build_object(
    'reference', r.reference, 'tableId', r.table_id, 'name', r.guest_name, 'email', r.email,
    'guests', r.guests, 'status', r.status, 'specialRequests', r.special_requests,
    'date', to_char(r.starts_at at time zone s.timezone, 'YYYY-MM-DD'),
    'time', to_char(r.starts_at at time zone s.timezone, 'HH24:MI'),
    'upcoming', r.starts_at > now()
  ) from public.restaurant_settings s
$$;

-- available | reserved | unavailable for every table at one time.
create function public.table_availability(p_date date, p_time time)
returns table (table_id text, status text) language plpgsql stable set search_path = public, extensions as $$
declare v_period tstzrange := public.reservation_period(p_date, p_time);
begin
  return query
    select t.id, case
      when not t.active then 'unavailable'
      when exists (
        select 1 from public.reservations r
        where r.table_id = t.id and r.status in ('confirmed','seated')
          and tstzrange(r.starts_at, r.ends_at, '[)') && v_period
      ) then 'reserved'
      else 'available' end
    from public.restaurant_tables t order by t.id;
end $$;

-- Checks shared by new and changed reservations.
create function public.check_table_fits(p_table text, p_guests integer)
returns void language plpgsql stable set search_path = public, extensions as $$
declare t public.restaurant_tables;
begin
  select * into t from public.restaurant_tables where id = p_table;
  if not found then raise exception 'UNKNOWN_TABLE'; end if;
  if not t.active then raise exception 'TABLE_UNAVAILABLE'; end if;
  if p_guests is null or p_guests < 1 or p_guests > t.seats then raise exception 'TOO_MANY_GUESTS'; end if;
  if p_guests < t.min_guests then raise exception 'TOO_FEW_GUESTS'; end if;
end $$;

create function public.create_reservation(
  p_table text, p_date date, p_time time, p_guests integer,
  p_name text, p_email text, p_phone text, p_requests text default ''
) returns jsonb language plpgsql set search_path = public, extensions as $$
declare
  v_period tstzrange := public.reservation_period(p_date, p_time);
  v_email text := lower(trim(p_email));
  v_bytes bytea;
  v_reference text;
  v_constraint text;
  r public.reservations;
begin
  perform public.check_table_fits(p_table, p_guests);

  -- One person cannot quietly fill the room. The lock makes the count reliable.
  perform pg_advisory_xact_lock(hashtext(v_email));
  if (select count(*) from public.reservations x
      where lower(x.email) = v_email and x.status = 'confirmed' and x.starts_at > now()) >= 3 then
    raise exception 'TOO_MANY_RESERVATIONS';
  end if;

  for attempt in 1..5 loop
    -- Random, easy to read aloud: no 0/O or 1/I.
    v_bytes := uuid_send(gen_random_uuid());
    v_reference := 'MSN-';
    foreach attempt in array array[0,1,2,3,4,5,10,11] loop
      v_reference := v_reference || substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', get_byte(v_bytes, attempt) % 32 + 1, 1);
    end loop;
    begin
      insert into public.reservations
        (reference, table_id, guest_name, email, phone, guests, special_requests, starts_at, ends_at)
      values (v_reference, p_table, trim(p_name), v_email, trim(p_phone), p_guests,
              coalesce(trim(p_requests), ''), lower(v_period), upper(v_period))
      returning * into r;
      return public.reservation_json(r);
    exception
      when exclusion_violation then raise exception 'TABLE_TAKEN';
      when check_violation then raise exception 'INVALID_DETAILS';
      when unique_violation then null; -- the same random reference came up twice: try another
    end;
  end loop;
  raise exception 'TRY_AGAIN';
end $$;

-- Guests prove who they are with the reference and the email address together.
create function public.find_reservation(p_reference text, p_email text)
returns jsonb language sql stable set search_path = public, extensions as $$
  select public.reservation_json(r) from public.reservations r
  where r.reference = upper(trim(p_reference)) and lower(r.email) = lower(trim(p_email))
$$;

create function public.cancel_reservation(p_reference text, p_email text)
returns jsonb language plpgsql set search_path = public, extensions as $$
declare r public.reservations;
begin
  update public.reservations set status = 'cancelled', updated_at = now()
  where reference = upper(trim(p_reference)) and lower(email) = lower(trim(p_email))
    and status = 'confirmed' and starts_at > now()
  returning * into r;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
  return public.reservation_json(r);
end $$;

create function public.move_reservation(p_reference text, p_email text, p_date date, p_time time)
returns jsonb language plpgsql set search_path = public, extensions as $$
declare
  v_period tstzrange := public.reservation_period(p_date, p_time);
  r public.reservations;
begin
  select * into r from public.reservations
  where reference = upper(trim(p_reference)) and lower(email) = lower(trim(p_email))
    and status = 'confirmed' and starts_at > now()
  for update;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
  perform public.check_table_fits(r.table_id, r.guests);
  update public.reservations
    set starts_at = lower(v_period), ends_at = upper(v_period), updated_at = now()
    where id = r.id returning * into r;
  return public.reservation_json(r);
exception when exclusion_violation then raise exception 'TABLE_TAKEN';
end $$;

-- ---------------------------------------------------------------- Staff

create function public.is_staff(p_user uuid) returns boolean
language sql stable set search_path = public, extensions as $$
  select exists (select 1 from public.staff where user_id = p_user)
$$;

create function public.staff_day(p_date date)
returns jsonb language sql stable set search_path = public, extensions as $$
  select jsonb_build_object(
    'reservations', coalesce((
      select jsonb_agg(public.reservation_json(r) || jsonb_build_object('id', r.id, 'phone', r.phone) order by r.starts_at, r.table_id)
      from public.reservations r, public.restaurant_settings s
      where (r.starts_at at time zone s.timezone)::date = p_date), '[]'::jsonb),
    'tables', (select jsonb_agg(jsonb_build_object('id', t.id, 'area', t.area, 'seats', t.seats, 'active', t.active) order by t.id)
               from public.restaurant_tables t)
  )
$$;

create function public.staff_set_status(p_id uuid, p_status text)
returns void language plpgsql set search_path = public, extensions as $$
begin
  update public.reservations set status = p_status, updated_at = now() where id = p_id;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
exception
  when exclusion_violation then raise exception 'TABLE_TAKEN';
  when check_violation then raise exception 'INVALID_DETAILS';
end $$;

create function public.staff_set_table(p_table text, p_active boolean)
returns void language plpgsql set search_path = public, extensions as $$
begin
  update public.restaurant_tables set active = p_active where id = p_table;
  if not found then raise exception 'UNKNOWN_TABLE'; end if;
end $$;

-- ---------------------------------------------------------------- Permissions

do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in (
      'reservation_period','reservation_json','table_availability','check_table_fits','create_reservation',
      'find_reservation','cancel_reservation','move_reservation','is_staff','staff_day','staff_set_status','staff_set_table')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

revoke all on public.restaurant_settings, public.restaurant_tables, public.reservations, public.staff from anon, authenticated;
grant select, insert, update, delete on public.restaurant_settings, public.restaurant_tables, public.reservations, public.staff to service_role;
