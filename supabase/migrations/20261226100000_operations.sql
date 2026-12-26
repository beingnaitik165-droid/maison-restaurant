-- MAISON restaurant operations: staff roles, menu, orders, kitchen, bills, payments, shifts, audit log.
-- Run once, after 20261226000000_reservations.sql. It adds to the reservation system and deletes nothing.
-- Everything happens in one transaction: if any line fails, nothing is changed.
--
-- Security model
--   * Guests never touch the database. The website's server calls a few functions with the secret key.
--   * Staff sign in, and every request they make runs as them. Row Level Security decides what they can read.
--   * Nobody can write to a table directly. Changes go through the functions below, and each one
--     checks the person's role first. Hiding a button is never the only protection.
--   * Money is stored in paise (1 rupee = 100 paise) so totals are exact.

begin;
set local search_path = public, extensions;

-- ================================================================ Staff and roles

-- People already on the staff list become owners. New people must be given a role.
alter table public.staff
  add column role text not null default 'owner'
    check (role in ('owner','manager','receptionist','waiter','kitchen','cashier')),
  add column full_name text not null default 'Owner' check (char_length(full_name) between 2 and 80),
  add column email text not null default '',
  add column phone text not null default '' check (char_length(phone) <= 20),
  add column active boolean not null default true,
  add column created_at timestamptz not null default now();
alter table public.staff alter column role drop default, alter column full_name drop default;
update public.staff s set email = coalesce(u.email, '') from auth.users u where u.id = s.user_id;

-- The signed-in person's role, or null for anyone who is not active staff.
create function public.staff_role() returns text
language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select role from public.staff where user_id = auth.uid() and active
$$;

create function public.has_role(variadic p_roles text[]) returns boolean
language sql stable set search_path = public, extensions, pg_temp as $$
  select coalesce(public.staff_role() = any (p_roles), false)
$$;

create function public.require_role(variadic p_roles text[]) returns uuid
language plpgsql stable set search_path = public, extensions, pg_temp as $$
begin
  if not coalesce(public.staff_role() = any (p_roles), false) then raise exception 'NOT_ALLOWED'; end if;
  return auth.uid();
end $$;

create function public.staff_name(p_user uuid) returns text
language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select full_name from public.staff where user_id = p_user and public.staff_role() is not null
$$;

create function public.restaurant_day(p_at timestamptz default now()) returns date
language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select (p_at at time zone timezone)::date from public.restaurant_settings
$$;

-- The previous staff page keeps working until the new website is deployed.
create or replace function public.is_staff(p_user uuid) returns boolean
language sql stable set search_path = public, extensions as $$
  select exists (select 1 from public.staff where user_id = p_user and active and role in ('owner','manager','receptionist'))
$$;

-- ================================================================ Audit log

create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid references public.staff (user_id) on delete set null,
  actor_name text not null,
  action text not null,
  entity text not null,
  entity_id text not null default '',
  details jsonb not null default '{}'
);
create index audit_log_at_idx on public.audit_log (at desc);

create function public.log_action(p_action text, p_entity text, p_id text, p_details jsonb default '{}')
returns void language sql security definer set search_path = public, extensions, pg_temp as $$
  insert into public.audit_log (actor, actor_name, action, entity, entity_id, details)
  select s.user_id, s.full_name, p_action, p_entity, coalesce(p_id, ''), jsonb_strip_nulls(p_details)
  from public.staff s where s.user_id = auth.uid()
$$;

-- ================================================================ Settings, tables, reservations

alter table public.restaurant_settings
  add column legal_name text not null default 'MAISON' check (char_length(legal_name) between 2 and 120),
  add column address text not null default '' check (char_length(address) <= 300),
  add column gstin text not null default '' check (gstin = '' or gstin ~ '^[0-9]{2}[A-Z0-9]{13}$'),
  -- Total GST, split equally into CGST and SGST on the bill. Confirm the right rate with an accountant.
  add column tax_percent numeric(5,2) not null default 5 check (tax_percent between 0 and 40),
  -- Offered at the till, never added by default. Zero switches it off.
  add column service_charge_percent numeric(5,2) not null default 0 check (service_charge_percent between 0 and 20),
  -- Larger discounts need a manager or the owner.
  add column cashier_discount_percent numeric(5,2) not null default 10 check (cashier_discount_percent between 0 and 100),
  add column receipt_footer text not null default 'Thank you for dining with us.' check (char_length(receipt_footer) <= 200);

alter table public.restaurant_tables
  add column state text not null default 'free' check (state in ('free','arrived','occupied','bill_requested','cleaning')),
  add column state_since timestamptz not null default now();

alter table public.reservations
  add column source text not null default 'online' check (source in ('online','staff','walk_in')),
  add column arrived_at timestamptz,
  -- Walk-ins and phone bookings may have no email or number. Online guests always do.
  alter column email drop not null,
  alter column phone drop not null,
  add constraint reservations_online_contact check (source <> 'online' or (email is not null and phone is not null));

-- ================================================================ Menu

create table public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  name text not null check (char_length(name) between 2 and 60),
  position integer not null default 0
);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.menu_categories (id),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,80}$'),
  name text not null check (char_length(name) between 2 and 80),
  description text not null default '' check (char_length(description) <= 300),
  price integer not null check (price between 0 and 10000000),
  diet text not null check (diet in ('veg','egg','non_veg')),
  allergens text[] not null default '{}',
  -- False until someone in the kitchen has checked the list against the real recipe.
  allergens_checked boolean not null default false,
  available boolean not null default true,
  image_url text check (image_url is null or (image_url ~ '^https://' and char_length(image_url) <= 500)),
  image_credit text not null default '' check (char_length(image_credit) <= 200),
  position integer not null default 0,
  -- Deleting hides a dish. Old bills still need to know what was sold.
  deleted_at timestamptz
);
create index menu_items_category_idx on public.menu_items (category_id, position) where deleted_at is null;

-- A size replaces the dish's price. An extra is added to it.
create table public.menu_options (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.menu_items (id) on delete cascade,
  kind text not null check (kind in ('size','extra')),
  name text not null check (char_length(name) between 1 and 60),
  price integer not null check (price between 0 and 10000000),
  position integer not null default 0,
  unique (item_id, kind, name)
);

-- The one menu used by the public page, the order screen and the admin page.
create function public.menu_json() returns jsonb
language sql stable set search_path = public, extensions, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'slug', c.slug, 'name', c.name, 'position', c.position, 'items', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', i.id, 'slug', i.slug, 'name', i.name, 'description', i.description, 'price', i.price, 'diet', i.diet,
      'allergens', i.allergens, 'allergensChecked', i.allergens_checked, 'available', i.available,
      'imageUrl', i.image_url, 'imageCredit', i.image_credit, 'options', (
        select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'kind', o.kind, 'name', o.name, 'price', o.price)
          order by o.kind desc, o.position, o.price), '[]') from public.menu_options o where o.item_id = i.id)
    ) order by i.position, i.name), '[]')
    from public.menu_items i where i.category_id = c.id and i.deleted_at is null
  )) order by c.position, c.name), '[]') from public.menu_categories c
$$;

-- ================================================================ Orders and kitchen

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity unique,
  table_id text not null references public.restaurant_tables (id),
  reservation_id uuid references public.reservations (id),
  guests smallint not null check (guests between 1 and 20),
  status text not null default 'open' check (status in ('open','billed','paid','cancelled')),
  opened_by uuid not null references public.staff (user_id),
  opened_at timestamptz not null default now(),
  closed_at timestamptz
);
-- A table can have only one unfinished order.
create unique index orders_one_live_per_table on public.orders (table_id) where status in ('open','billed');
create index orders_opened_at_idx on public.orders (opened_at desc);

create table public.kitchen_tickets (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id),
  -- Made by the waiter's device. Sending the same round twice (bad signal, double tap) creates one ticket.
  request_key uuid not null unique,
  status text not null default 'new' check (status in ('new','accepted','preparing','ready','served','cancelled')),
  sent_by uuid not null references public.staff (user_id),
  sent_at timestamptz not null default now(),
  handled_by uuid references public.staff (user_id),
  accepted_at timestamptz,
  ready_at timestamptz,
  served_by uuid references public.staff (user_id),
  served_at timestamptz
);
create index kitchen_tickets_live_idx on public.kitchen_tickets (status, sent_at) where status not in ('served','cancelled');
create index kitchen_tickets_order_idx on public.kitchen_tickets (order_id);

-- Names and prices are copied, so changing the menu later never changes an old bill.
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id),
  ticket_id uuid not null references public.kitchen_tickets (id),
  menu_item_id uuid not null references public.menu_items (id),
  category text not null,
  name text not null,
  size text,
  extras jsonb not null default '[]',
  diet text not null,
  unit_price integer not null check (unit_price >= 0),
  quantity smallint not null check (quantity between 1 and 50),
  note text not null default '' check (char_length(note) <= 200),
  voided_at timestamptz,
  voided_by uuid references public.staff (user_id),
  void_reason text
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_ticket_idx on public.order_items (ticket_id);

-- ================================================================ Bills and payments

create table public.bill_numbers (year text primary key, last integer not null);

create table public.bills (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  order_id uuid not null references public.orders (id),
  subtotal integer not null check (subtotal >= 0),
  discount integer not null default 0 check (discount between 0 and subtotal),
  discount_reason text not null default '',
  service_charge integer not null default 0 check (service_charge >= 0),
  service_charge_percent numeric(5,2) not null default 0,
  tax_percent numeric(5,2) not null,
  cgst integer not null check (cgst >= 0),
  sgst integer not null check (sgst >= 0),
  round_off integer not null default 0 check (round_off between -50 and 50),
  total integer not null,
  status text not null default 'pending' check (status in ('pending','paid','partly_refunded','refunded','void')),
  created_by uuid not null references public.staff (user_id),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  void_reason text,
  check (total = subtotal - discount + service_charge + cgst + sgst + round_off),
  check (discount = 0 or discount_reason <> '')
);
create unique index bills_one_live_per_order on public.bills (order_id) where status <> 'void';
create index bills_created_at_idx on public.bills (created_at desc);
create index bills_paid_at_idx on public.bills (paid_at desc);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references public.bills (id),
  request_key uuid not null unique,
  kind text not null check (kind in ('payment','refund')),
  method text not null check (method in ('cash','card','upi','other')),
  amount integer not null check (amount > 0),
  -- Card slip or UPI transaction number. Cash has none.
  reference text not null default '' check (char_length(reference) <= 60),
  reason text not null default '' check (char_length(reason) <= 200),
  recorded_by uuid not null references public.staff (user_id),
  created_at timestamptz not null default now(),
  check (kind = 'refund' or method = 'cash' or char_length(reference) >= 4),
  check (kind = 'payment' or reason <> '')
);
create index payments_bill_idx on public.payments (bill_id);
create index payments_created_at_idx on public.payments (created_at desc);
-- The same card slip or UPI number cannot be used to settle two bills.
create unique index payments_reference_once on public.payments (method, upper(reference)) where kind = 'payment' and method <> 'cash';

-- ================================================================ Shifts and attendance

create table public.shifts (
  id text primary key check (id in ('morning','afternoon','evening')),
  name text not null,
  starts time not null,
  ends time not null
);
insert into public.shifts values
  ('morning', 'Morning', '08:00', '13:00'), ('afternoon', 'Afternoon', '12:30', '17:30'), ('evening', 'Evening', '17:00', '23:30');

create table public.shift_assignments (
  staff_id uuid not null references public.staff (user_id) on delete cascade,
  work_date date not null,
  shift_id text not null references public.shifts (id),
  primary key (staff_id, work_date, shift_id)
);
create index shift_assignments_date_idx on public.shift_assignments (work_date);

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff (user_id) on delete cascade,
  clock_in timestamptz not null default now(),
  clock_out timestamptz check (clock_out > clock_in),
  corrected_by uuid references public.staff (user_id)
);
create unique index attendance_one_open on public.attendance (staff_id) where clock_out is null;
create index attendance_clock_in_idx on public.attendance (clock_in desc);

-- ================================================================ Reservation functions for staff

create function public.save_reservation(
  p_id uuid, p_table text, p_date date, p_time time, p_guests integer,
  p_name text, p_phone text, p_email text, p_requests text
) returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  s public.restaurant_settings; r public.reservations; v_start timestamptz; v_bytes bytea; v_ref text; n integer;
begin
  perform public.require_role('owner','manager','receptionist');
  select * into s from public.restaurant_settings;
  if p_date is null or p_time is null then raise exception 'INVALID_TIME'; end if;
  v_start := (p_date + p_time) at time zone s.timezone;
  -- Staff may choose any time, not only the online ones, but not the past.
  if v_start < now() - interval '15 minutes' then raise exception 'IN_THE_PAST'; end if;
  if p_date > public.restaurant_day() + 365 then raise exception 'TOO_FAR_AHEAD'; end if;
  perform 1 from public.restaurant_tables where id = p_table and active;
  if not found then raise exception 'TABLE_UNAVAILABLE'; end if;
  if p_guests is null or p_guests < 1 or p_guests > (select seats from public.restaurant_tables where id = p_table) then
    raise exception 'TOO_MANY_GUESTS';
  end if;

  if p_id is not null then
    update public.reservations set table_id = p_table, starts_at = v_start,
      ends_at = v_start + make_interval(mins => s.seating_minutes), guests = p_guests, guest_name = trim(p_name),
      phone = nullif(trim(p_phone), ''), email = nullif(lower(trim(p_email)), ''),
      special_requests = coalesce(trim(p_requests), ''), updated_at = now()
    where id = p_id and status = 'confirmed' and arrived_at is null returning * into r;
    if not found then raise exception 'CANNOT_CHANGE'; end if;
    perform public.log_action('changed', 'reservation', r.reference, jsonb_build_object('table', r.table_id, 'guests', r.guests));
  else
    v_bytes := uuid_send(gen_random_uuid());
    v_ref := 'MSN-';
    foreach n in array array[0,1,2,3,4,5,10,11] loop
      v_ref := v_ref || substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', get_byte(v_bytes, n) % 32 + 1, 1);
    end loop;
    insert into public.reservations (reference, table_id, guest_name, email, phone, guests, special_requests, starts_at, ends_at, source)
    values (v_ref, p_table, trim(p_name), nullif(lower(trim(p_email)), ''), nullif(trim(p_phone), ''), p_guests,
      coalesce(trim(p_requests), ''), v_start, v_start + make_interval(mins => s.seating_minutes), 'staff')
    returning * into r;
    perform public.log_action('created', 'reservation', r.reference, jsonb_build_object('table', r.table_id, 'guests', r.guests));
  end if;
  return public.reservation_json(r);
exception
  when exclusion_violation then raise exception 'TABLE_TAKEN';
  when check_violation or not_null_violation then raise exception 'INVALID_DETAILS';
end $$;

-- cancelled, no_show, or back to confirmed. Seating has its own function.
create function public.set_reservation_status(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare r public.reservations;
begin
  perform public.require_role('owner','manager','receptionist');
  select * into r from public.reservations where id = p_id for update;
  if not found or r.status = 'seated' or r.status = 'completed'
    or p_status not in ('confirmed','cancelled','no_show') then raise exception 'CANNOT_CHANGE'; end if;
  update public.reservations set status = p_status, arrived_at = null, updated_at = now() where id = p_id;
  if r.arrived_at is not null then
    update public.restaurant_tables set state = 'free', state_since = now() where id = r.table_id and state = 'arrived';
  end if;
  perform public.log_action(p_status, 'reservation', r.reference);
exception when exclusion_violation then raise exception 'TABLE_TAKEN';
end $$;

create function public.check_in(p_id uuid)
returns void language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare r public.reservations;
begin
  perform public.require_role('owner','manager','receptionist');
  update public.reservations set arrived_at = now(), updated_at = now()
    where id = p_id and status = 'confirmed' and arrived_at is null
      and public.restaurant_day(starts_at) = public.restaurant_day() returning * into r;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
  -- If the last guests are still there, the table keeps its state and the new party waits.
  update public.restaurant_tables set state = 'arrived', state_since = now() where id = r.table_id and state = 'free';
  perform public.log_action('checked in', 'reservation', r.reference);
end $$;

-- Seats a booked party and opens its order.
create function public.seat_reservation(p_id uuid)
returns uuid language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare r public.reservations; v_user uuid; v_order uuid;
begin
  v_user := public.require_role('owner','manager','receptionist','waiter');
  select * into r from public.reservations where id = p_id and status = 'confirmed'
    and public.restaurant_day(starts_at) = public.restaurant_day() for update;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
  update public.restaurant_tables set state = 'occupied', state_since = now()
    where id = r.table_id and active and state in ('free','arrived');
  if not found then raise exception 'TABLE_OCCUPIED'; end if;
  update public.reservations set status = 'seated', arrived_at = coalesce(arrived_at, now()), updated_at = now() where id = p_id;
  insert into public.orders (table_id, reservation_id, guests, opened_by) values (r.table_id, r.id, r.guests, v_user) returning id into v_order;
  perform public.log_action('seated', 'reservation', r.reference, jsonb_build_object('table', r.table_id));
  return v_order;
exception when unique_violation then raise exception 'TABLE_OCCUPIED';
end $$;

-- Guests without a booking. They hold the table like a reservation does, so nobody can book it online meanwhile.
create function public.seat_walk_in(p_table text, p_guests integer, p_name text)
returns uuid language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_user uuid; v_order uuid; v_next timestamptz; v_end timestamptz; v_id uuid; v_minutes integer;
begin
  v_user := public.require_role('owner','manager','receptionist','waiter');
  select seating_minutes into v_minutes from public.restaurant_settings;
  perform 1 from public.restaurant_tables where id = p_table and active and state = 'free' for update;
  if not found then raise exception 'TABLE_OCCUPIED'; end if;
  if p_guests is null or p_guests < 1 or p_guests > (select seats from public.restaurant_tables where id = p_table) then
    raise exception 'TOO_MANY_GUESTS';
  end if;
  -- A booking later this evening shortens the stay. Under 45 minutes is not worth offering.
  select min(starts_at) into v_next from public.reservations
    where table_id = p_table and status = 'confirmed' and ends_at > now();
  v_end := least(now() + make_interval(mins => v_minutes), coalesce(v_next, 'infinity'));
  if v_end < now() + interval '45 minutes' then raise exception 'BOOKED_SOON'; end if;
  insert into public.reservations (reference, table_id, guest_name, guests, starts_at, ends_at, status, source, arrived_at)
    values ('WLK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)), p_table,
      coalesce(nullif(trim(p_name), ''), 'Walk-in'), p_guests, now(), v_end, 'seated', 'walk_in', now()) returning id into v_id;
  update public.restaurant_tables set state = 'occupied', state_since = now() where id = p_table;
  insert into public.orders (table_id, reservation_id, guests, opened_by) values (p_table, v_id, p_guests, v_user) returning id into v_order;
  perform public.log_action('seated', 'walk-in', p_table, jsonb_build_object('guests', p_guests));
  return v_order;
exception
  when exclusion_violation then raise exception 'TABLE_TAKEN';
  when unique_violation then raise exception 'TABLE_OCCUPIED';
  when check_violation then raise exception 'INVALID_DETAILS';
end $$;

-- bill_requested <-> occupied, or cleaning -> free.
create function public.set_table_state(p_table text, p_state text)
returns void language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  perform public.require_role('owner','manager','receptionist','waiter','cashier');
  if p_state = 'bill_requested' then
    update public.restaurant_tables t set state = 'bill_requested', state_since = now() where id = p_table and state = 'occupied'
      and exists (select 1 from public.order_items i join public.orders o on o.id = i.order_id
                  where o.table_id = t.id and o.status = 'open' and i.voided_at is null);
  elsif p_state = 'occupied' then
    update public.restaurant_tables t set state = 'occupied', state_since = now() where id = p_table and state = 'bill_requested'
      and exists (select 1 from public.orders o where o.table_id = t.id and o.status = 'open');
  elsif p_state = 'free' then
    -- Someone booked may already be waiting at reception for this table.
    update public.restaurant_tables t set state_since = now(), state = case when exists (
        select 1 from public.reservations r where r.table_id = t.id and r.status = 'confirmed' and r.arrived_at is not null
      ) then 'arrived' else 'free' end where id = p_table and state = 'cleaning';
  else raise exception 'CANNOT_CHANGE'; end if;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
end $$;

-- Guests left without ordering, or everything was cancelled.
create function public.release_table(p_table text)
returns void language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare o public.orders;
begin
  perform public.require_role('owner','manager','receptionist','waiter');
  select * into o from public.orders where table_id = p_table and status in ('open','billed') for update;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
  if o.status = 'billed' or exists (select 1 from public.order_items where order_id = o.id and voided_at is null) then
    raise exception 'UNPAID_ORDER';
  end if;
  update public.orders set status = 'cancelled', closed_at = now() where id = o.id;
  update public.reservations set status = 'completed', updated_at = now() where id = o.reservation_id and status = 'seated';
  update public.restaurant_tables set state = 'cleaning', state_since = now() where id = p_table;
  perform public.log_action('released', 'table', p_table);
end $$;

-- ================================================================ Order functions

-- p_items: [{"itemId", "sizeId", "extraIds": [], "quantity", "note"}]. Prices come from the menu, never from the device.
create function public.send_order(p_order uuid, p_key uuid, p_items jsonb)
returns uuid language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  v_user uuid; v_ticket uuid; o public.orders; line jsonb; m public.menu_items; v_size public.menu_options;
  v_extras jsonb; v_extra_total integer; v_wanted integer; v_found integer;
begin
  v_user := public.require_role('owner','manager','waiter');
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
  select id into v_ticket from public.kitchen_tickets where request_key = p_key and order_id = p_order;
  if found then return v_ticket; end if;
  if o.status <> 'open' then raise exception 'ORDER_CLOSED'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 60 then
    raise exception 'EMPTY_ORDER';
  end if;

  insert into public.kitchen_tickets (order_id, request_key, sent_by) values (p_order, p_key, v_user) returning id into v_ticket;
  for line in select * from jsonb_array_elements(p_items) loop
    select * into m from public.menu_items where id = (line->>'itemId')::uuid and deleted_at is null;
    if not found or not m.available then raise exception 'DISH_UNAVAILABLE'; end if;
    v_size := null;
    if exists (select 1 from public.menu_options where item_id = m.id and kind = 'size') then
      select * into v_size from public.menu_options where item_id = m.id and kind = 'size' and id = nullif(line->>'sizeId','')::uuid;
      if not found then raise exception 'CHOOSE_SIZE'; end if;
    end if;
    select count(distinct x), coalesce(sum(op.price), 0), count(op.id),
        coalesce(jsonb_agg(jsonb_build_object('name', op.name, 'price', op.price)) filter (where op.id is not null), '[]')
      into v_wanted, v_extra_total, v_found, v_extras
      from (select distinct jsonb_array_elements_text(coalesce(line->'extraIds', '[]')) x) w
      left join public.menu_options op on op.id = w.x::uuid and op.item_id = m.id and op.kind = 'extra';
    if v_wanted <> v_found then raise exception 'DISH_UNAVAILABLE'; end if;
    insert into public.order_items (order_id, ticket_id, menu_item_id, category, name, size, extras, diet, unit_price, quantity, note)
      select p_order, v_ticket, m.id, c.name, m.name, v_size.name, v_extras, m.diet,
        coalesce(v_size.price, m.price) + v_extra_total, (line->>'quantity')::smallint, coalesce(trim(line->>'note'), '')
      from public.menu_categories c where c.id = m.category_id;
  end loop;
  update public.restaurant_tables set state = 'occupied', state_since = now() where id = o.table_id and state = 'bill_requested';
  return v_ticket;
exception
  when check_violation or not_null_violation or invalid_text_representation or numeric_value_out_of_range then
    raise exception 'INVALID_DETAILS';
end $$;

create function public.advance_ticket(p_ticket uuid, p_status text)
returns void language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_user uuid; v_now text;
begin
  if p_status = 'served' then v_user := public.require_role('owner','manager','waiter');
  else v_user := public.require_role('owner','manager','kitchen'); end if;
  select status into v_now from public.kitchen_tickets where id = p_ticket for update;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
  if v_now = p_status then return; end if; -- two people pressed the same button
  if (v_now, p_status) not in (('new','accepted'), ('accepted','preparing'), ('preparing','ready'), ('ready','served')) then
    raise exception 'CANNOT_CHANGE';
  end if;
  update public.kitchen_tickets set status = p_status,
    handled_by = case when p_status = 'served' then handled_by else v_user end,
    accepted_at = case when p_status = 'accepted' then now() else accepted_at end,
    ready_at = case when p_status = 'ready' then now() else ready_at end,
    served_at = case when p_status = 'served' then now() else served_at end,
    served_by = case when p_status = 'served' then v_user else served_by end
  where id = p_ticket;
end $$;

-- A waiter can take a dish off until the kitchen accepts it. After that it needs a manager.
create function public.void_item(p_item uuid, p_reason text)
returns void language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_user uuid; i public.order_items; v_order text; v_ticket text;
begin
  v_user := public.require_role('owner','manager','waiter');
  if char_length(coalesce(trim(p_reason), '')) < 3 then raise exception 'REASON_NEEDED'; end if;
  select * into i from public.order_items where id = p_item;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
  -- Same locking order as sending and billing, so they can never overlap.
  select status into v_order from public.orders where id = i.order_id for update;
  select status into v_ticket from public.kitchen_tickets where id = i.ticket_id for update;
  if v_order <> 'open' then raise exception 'ORDER_CLOSED'; end if;
  if v_ticket <> 'new' and not public.has_role('owner','manager') then raise exception 'NEEDS_MANAGER'; end if;
  update public.order_items set voided_at = now(), voided_by = v_user, void_reason = left(trim(p_reason), 200)
    where id = p_item and voided_at is null;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
  if not exists (select 1 from public.order_items where ticket_id = i.ticket_id and voided_at is null) then
    update public.kitchen_tickets set status = 'cancelled' where id = i.ticket_id and status <> 'served';
  end if;
  perform public.log_action('removed', 'order item', i.name, jsonb_build_object('quantity', i.quantity, 'amount', i.unit_price * i.quantity, 'reason', trim(p_reason)));
end $$;

-- ================================================================ Billing functions

-- One place for the arithmetic, so the preview and the saved bill can never disagree.
create function public.bill_amounts(p_order uuid, p_discount_percent numeric, p_discount_amount integer, p_service boolean)
returns jsonb language plpgsql stable security definer set search_path = public, extensions, pg_temp as $$
declare s public.restaurant_settings; v_sub integer; v_disc integer; v_service integer; v_net integer; v_half integer; v_raw integer; v_total integer;
begin
  perform public.require_role('owner','manager','cashier');
  select * into s from public.restaurant_settings;
  select coalesce(sum(unit_price * quantity), 0) into v_sub from public.order_items where order_id = p_order and voided_at is null;
  if coalesce(p_discount_percent, 0) not between 0 and 100 or coalesce(p_discount_amount, 0) not between 0 and v_sub then
    raise exception 'INVALID_DISCOUNT';
  end if;
  v_disc := case when coalesce(p_discount_percent, 0) > 0 then round(v_sub * p_discount_percent / 100) else coalesce(p_discount_amount, 0) end;
  v_service := case when p_service then round((v_sub - v_disc) * s.service_charge_percent / 100) else 0 end;
  v_net := v_sub - v_disc + v_service;
  v_half := round(v_net * s.tax_percent / 200);
  v_raw := v_net + 2 * v_half;
  v_total := round(v_raw / 100.0) * 100; -- to the nearest rupee
  return jsonb_build_object('subtotal', v_sub, 'discount', v_disc, 'serviceCharge', v_service,
    'serviceChargePercent', case when p_service then s.service_charge_percent else 0 end, 'taxPercent', s.tax_percent,
    'cgst', v_half, 'sgst', v_half, 'roundOff', v_total - v_raw, 'total', v_total);
end $$;

-- Closes the order once a bill is fully paid.
create function public.finish_bill(p_bill uuid)
returns void language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare o public.orders;
begin
  update public.bills set status = 'paid', paid_at = now() where id = p_bill;
  update public.orders set status = 'paid', closed_at = now() where id = (select order_id from public.bills where id = p_bill) returning * into o;
  update public.reservations set status = 'completed', updated_at = now() where id = o.reservation_id and status = 'seated';
  update public.restaurant_tables set state = 'cleaning', state_since = now() where id = o.table_id;
end $$;

create function public.create_bill(p_order uuid, p_discount_percent numeric, p_discount_amount integer, p_reason text, p_service boolean)
returns uuid language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_user uuid; o public.orders; a jsonb; v_year text; v_seq integer; v_id uuid; v_day date := public.restaurant_day(); v_start integer;
begin
  v_user := public.require_role('owner','manager','cashier');
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
  if o.status = 'billed' then return (select id from public.bills where order_id = p_order and status <> 'void'); end if;
  if o.status <> 'open' then raise exception 'ORDER_CLOSED'; end if;
  if exists (select 1 from public.kitchen_tickets where order_id = p_order and status not in ('served','cancelled')) then
    raise exception 'KITCHEN_NOT_FINISHED';
  end if;
  a := public.bill_amounts(p_order, p_discount_percent, p_discount_amount, coalesce(p_service, false));
  if (a->>'subtotal')::integer = 0 then raise exception 'EMPTY_ORDER'; end if;
  if (a->>'discount')::integer > 0 then
    if char_length(coalesce(trim(p_reason), '')) < 3 then raise exception 'REASON_NEEDED'; end if;
    if not public.has_role('owner','manager') and (a->>'discount')::numeric * 100 / (a->>'subtotal')::numeric
      > (select cashier_discount_percent from public.restaurant_settings) then raise exception 'NEEDS_MANAGER'; end if;
  end if;

  -- Bill numbers run without gaps through the Indian financial year (April to March).
  v_start := extract(year from v_day)::integer - case when extract(month from v_day) < 4 then 1 else 0 end;
  v_year := lpad((v_start % 100)::text, 2, '0') || '-' || lpad(((v_start + 1) % 100)::text, 2, '0');
  insert into public.bill_numbers values (v_year, 1) on conflict (year) do update set last = bill_numbers.last + 1 returning last into v_seq;

  insert into public.bills (number, order_id, subtotal, discount, discount_reason, service_charge, service_charge_percent, tax_percent, cgst, sgst, round_off, total, created_by)
  values ('MSN/' || v_year || '/' || lpad(v_seq::text, 5, '0'), p_order, (a->>'subtotal')::integer, (a->>'discount')::integer,
    case when (a->>'discount')::integer > 0 then left(trim(p_reason), 200) else '' end,
    (a->>'serviceCharge')::integer, (a->>'serviceChargePercent')::numeric, (a->>'taxPercent')::numeric,
    (a->>'cgst')::integer, (a->>'sgst')::integer, (a->>'roundOff')::integer, (a->>'total')::integer, v_user) returning id into v_id;
  update public.orders set status = 'billed' where id = p_order;
  update public.restaurant_tables set state = 'bill_requested', state_since = now() where id = o.table_id and state <> 'bill_requested';
  if (a->>'discount')::integer > 0 then
    perform public.log_action('discounted', 'bill', (select number from public.bills where id = v_id),
      jsonb_build_object('amount', (a->>'discount')::integer, 'reason', trim(p_reason)));
  end if;
  if (a->>'total')::integer = 0 then perform public.finish_bill(v_id); end if;
  return v_id;
end $$;

create function public.void_bill(p_bill uuid, p_reason text)
returns void language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare b public.bills; v_table text;
begin
  perform public.require_role('owner','manager');
  if char_length(coalesce(trim(p_reason), '')) < 3 then raise exception 'REASON_NEEDED'; end if;
  select * into b from public.bills where id = p_bill for update;
  if not found or b.status <> 'pending' or exists (select 1 from public.payments where bill_id = p_bill) then
    raise exception 'CANNOT_CHANGE';
  end if;
  update public.bills set status = 'void', void_reason = left(trim(p_reason), 200) where id = p_bill;
  update public.orders set status = 'open' where id = b.order_id returning table_id into v_table;
  update public.restaurant_tables set state = 'occupied', state_since = now() where id = v_table;
  perform public.log_action('voided', 'bill', b.number, jsonb_build_object('total', b.total, 'reason', trim(p_reason)));
end $$;

-- Records money a person has actually taken. Card and UPI need the number from the slip or app.
create function public.record_payment(p_bill uuid, p_key uuid, p_method text, p_amount integer, p_reference text)
returns text language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_user uuid; b public.bills; v_due integer; v_constraint text;
begin
  v_user := public.require_role('owner','manager','cashier');
  select * into b from public.bills where id = p_bill for update;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
  if exists (select 1 from public.payments where request_key = p_key and bill_id = p_bill) then return b.status; end if;
  if b.status <> 'pending' then raise exception 'ALREADY_PAID'; end if;
  if p_method <> 'cash' and char_length(coalesce(trim(p_reference), '')) < 4 then raise exception 'REFERENCE_NEEDED'; end if;
  select b.total - coalesce(sum(amount), 0) into v_due from public.payments where bill_id = p_bill and kind = 'payment';
  if p_amount is null or p_amount < 1 or p_amount > v_due then raise exception 'WRONG_AMOUNT'; end if;
  insert into public.payments (bill_id, request_key, kind, method, amount, reference, recorded_by)
    values (p_bill, p_key, 'payment', p_method, p_amount, coalesce(trim(p_reference), ''), v_user);
  if p_amount = v_due then perform public.finish_bill(p_bill); return 'paid'; end if;
  return 'pending';
exception
  when unique_violation then raise exception 'REFERENCE_USED';
  when check_violation or not_null_violation then raise exception 'INVALID_DETAILS';
end $$;

-- Records a refund. It does not move money: that happens on the card machine, in the UPI app or at the till.
create function public.record_refund(p_bill uuid, p_key uuid, p_method text, p_amount integer, p_reference text, p_reason text)
returns text language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_user uuid; b public.bills; v_left integer;
begin
  v_user := public.require_role('owner','manager');
  select * into b from public.bills where id = p_bill for update;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
  if exists (select 1 from public.payments where request_key = p_key and bill_id = p_bill) then return b.status; end if;
  if b.status not in ('paid','partly_refunded') then raise exception 'CANNOT_CHANGE'; end if;
  if char_length(coalesce(trim(p_reason), '')) < 3 then raise exception 'REASON_NEEDED'; end if;
  select coalesce(sum(case kind when 'payment' then amount else -amount end), 0) into v_left from public.payments where bill_id = p_bill;
  if p_amount is null or p_amount < 1 or p_amount > v_left then raise exception 'WRONG_AMOUNT'; end if;
  insert into public.payments (bill_id, request_key, kind, method, amount, reference, reason, recorded_by)
    values (p_bill, p_key, 'refund', p_method, p_amount, coalesce(trim(p_reference), ''), trim(p_reason), v_user);
  update public.bills set status = case when p_amount = v_left then 'refunded' else 'partly_refunded' end where id = p_bill returning * into b;
  perform public.log_action('refunded', 'bill', b.number, jsonb_build_object('amount', p_amount, 'method', p_method, 'reason', trim(p_reason)));
  return b.status;
exception when check_violation or not_null_violation then raise exception 'INVALID_DETAILS';
end $$;

-- ================================================================ Shifts

create function public.clock_in() returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  insert into public.attendance (staff_id) values (public.require_role('owner','manager','receptionist','waiter','kitchen','cashier'));
exception when unique_violation then raise exception 'ALREADY_CLOCKED_IN';
end $$;

create function public.clock_out() returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  update public.attendance set clock_out = greatest(now(), clock_in + interval '1 second')
    where staff_id = public.require_role('owner','manager','receptionist','waiter','kitchen','cashier') and clock_out is null;
  if not found then raise exception 'NOT_CLOCKED_IN'; end if;
end $$;

-- For someone who forgot to clock out.
create function public.correct_attendance(p_id uuid, p_out timestamptz) returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_user uuid := public.require_role('owner','manager'); a public.attendance;
begin
  if p_out > now() then raise exception 'INVALID_TIME'; end if;
  update public.attendance set clock_out = p_out, corrected_by = v_user where id = p_id returning * into a;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
  perform public.log_action('corrected', 'attendance', public.staff_name(a.staff_id), jsonb_build_object('clockOut', p_out));
exception when check_violation then raise exception 'INVALID_TIME';
end $$;

create function public.assign_shift(p_staff uuid, p_date date, p_shift text, p_on boolean) returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  perform public.require_role('owner','manager');
  if p_on then insert into public.shift_assignments values (p_staff, p_date, p_shift) on conflict do nothing;
  else delete from public.shift_assignments where staff_id = p_staff and work_date = p_date and shift_id = p_shift; end if;
exception when foreign_key_violation or not_null_violation then raise exception 'INVALID_DETAILS';
end $$;

create function public.roster(p_from date, p_to date) returns jsonb
language sql stable set search_path = public, extensions, pg_temp as $$
  select jsonb_build_object(
    'shifts', (select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'starts', to_char(starts,'HH24:MI'), 'ends', to_char(ends,'HH24:MI')) order by starts) from public.shifts),
    'assignments', (select coalesce(jsonb_agg(jsonb_build_object('staffId', staff_id, 'date', work_date, 'shift', shift_id)), '[]')
      from public.shift_assignments where work_date between p_from and p_to),
    'attendance', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'staffId', a.staff_id, 'name', public.staff_name(a.staff_id),
        'date', public.restaurant_day(a.clock_in), 'in', a.clock_in, 'out', a.clock_out, 'corrected', a.corrected_by is not null,
        'minutes', floor(extract(epoch from coalesce(a.clock_out, now()) - a.clock_in) / 60)) order by a.clock_in desc), '[]')
      from public.attendance a where public.restaurant_day(a.clock_in) between p_from and p_to))
$$;

-- ================================================================ Reading: floor, orders, kitchen, bills

create function public.floor_state() returns jsonb
language plpgsql stable security definer set search_path = public, extensions, pg_temp as $$
declare v_guests boolean;
begin
  perform public.require_role('owner','manager','receptionist','waiter','kitchen','cashier');
  v_guests := public.has_role('owner','manager','receptionist','waiter');
  return (select jsonb_agg(jsonb_build_object(
    'id', t.id, 'area', t.area, 'seats', t.seats, 'minGuests', t.min_guests, 'since', t.state_since,
    'status', case
      when not t.active and t.state = 'free' then 'out_of_service'
      when t.state = 'occupied' and o.cooking > 0 then 'food_preparing'
      when t.state <> 'free' then t.state
      when n.id is not null and n.starts_at < now() + interval '2 hours' then 'reserved'
      else 'available' end,
    'ready', coalesce(o.ready, 0), 'orderId', o.id, 'orderNumber', o.number, 'orderStatus', o.status, 'guests', o.guests, 'total', o.total,
    'guestName', case when v_guests then o.guest_name end, 'requests', case when v_guests then o.special_requests end,
    'next', case when n.id is not null then jsonb_build_object('id', n.id, 'time', to_char(n.starts_at at time zone s.timezone, 'HH24:MI'),
      'guests', n.guests, 'arrived', n.arrived_at is not null,
      'name', case when v_guests then n.guest_name end, 'requests', case when v_guests then n.special_requests end) end
    ) order by t.id)
  from public.restaurant_tables t cross join public.restaurant_settings s
  left join lateral (
    select x.id, x.number, x.status, x.guests, r.guest_name, r.special_requests,
      (select count(*) from public.kitchen_tickets k where k.order_id = x.id and k.status in ('new','accepted','preparing')) cooking,
      (select count(*) from public.kitchen_tickets k where k.order_id = x.id and k.status = 'ready') ready,
      (select coalesce(sum(i.unit_price * i.quantity), 0) from public.order_items i where i.order_id = x.id and i.voided_at is null) total
    from public.orders x left join public.reservations r on r.id = x.reservation_id
    where x.table_id = t.id and x.status in ('open','billed')) o on true
  left join lateral (
    select * from public.reservations r where r.table_id = t.id and r.status = 'confirmed' and r.ends_at > now()
      and public.restaurant_day(r.starts_at) = public.restaurant_day() order by r.starts_at limit 1) n on true);
end $$;

-- Contact details: only roles allowed by Row Level Security get any rows.
create function public.reservation_book(p_date date) returns jsonb
language sql stable set search_path = public, extensions, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'reference', r.reference, 'tableId', r.table_id, 'name', r.guest_name,
    'email', r.email, 'phone', r.phone, 'guests', r.guests, 'requests', r.special_requests, 'status', r.status, 'source', r.source,
    'arrived', r.arrived_at is not null, 'date', to_char(r.starts_at at time zone s.timezone, 'YYYY-MM-DD'),
    'time', to_char(r.starts_at at time zone s.timezone, 'HH24:MI')) order by r.starts_at, r.table_id), '[]')
  from public.reservations r, public.restaurant_settings s where (r.starts_at at time zone s.timezone)::date = p_date
$$;

create function public.order_items_json(p_ticket uuid) returns jsonb
language sql stable set search_path = public, extensions, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name, 'size', i.size, 'extras', i.extras, 'diet', i.diet,
    'price', i.unit_price, 'quantity', i.quantity, 'note', i.note, 'voided', i.voided_at is not null, 'voidReason', i.void_reason) order by i.name, i.id), '[]')
  from public.order_items i where i.ticket_id = p_ticket
$$;

create function public.order_detail(p_order uuid) returns jsonb
language sql stable set search_path = public, extensions, pg_temp as $$
  select jsonb_build_object('id', o.id, 'number', o.number, 'tableId', o.table_id, 'guests', o.guests, 'status', o.status,
    'openedAt', o.opened_at, 'closedAt', o.closed_at, 'waiter', public.staff_name(o.opened_by),
    'billId', (select b.id from public.bills b where b.order_id = o.id and b.status <> 'void'),
    'total', (select coalesce(sum(i.unit_price * i.quantity), 0) from public.order_items i where i.order_id = o.id and i.voided_at is null),
    'tickets', (select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'status', k.status, 'sentAt', k.sent_at,
      'sentBy', public.staff_name(k.sent_by), 'items', public.order_items_json(k.id)) order by k.sent_at), '[]')
      from public.kitchen_tickets k where k.order_id = o.id))
  from public.orders o where o.id = p_order
$$;

create function public.order_history(p_date date) returns jsonb
language sql stable set search_path = public, extensions, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'number', o.number, 'tableId', o.table_id, 'guests', o.guests, 'status', o.status,
    'openedAt', o.opened_at, 'waiter', public.staff_name(o.opened_by),
    'items', (select coalesce(sum(i.quantity), 0) from public.order_items i where i.order_id = o.id and i.voided_at is null),
    'total', (select coalesce(sum(i.unit_price * i.quantity), 0) from public.order_items i where i.order_id = o.id and i.voided_at is null)
  ) order by o.opened_at desc), '[]') from public.orders o
  where public.restaurant_day(o.opened_at) = p_date or (p_date = public.restaurant_day() and o.status in ('open','billed'))
$$;

create function public.kitchen_board() returns jsonb
language sql stable set search_path = public, extensions, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'status', k.status, 'sentAt', k.sent_at, 'readyAt', k.ready_at, 'tableId', o.table_id,
    'orderNumber', o.number, 'waiter', public.staff_name(k.sent_by), 'items', public.order_items_json(k.id)) order by k.sent_at), '[]')
  from public.kitchen_tickets k join public.orders o on o.id = k.order_id where k.status in ('new','accepted','preparing','ready')
$$;

create function public.bill_book(p_date date) returns jsonb
language sql stable set search_path = public, extensions, pg_temp as $$
  select jsonb_build_object(
    'waiting', (select coalesce(jsonb_agg(jsonb_build_object('orderId', o.id, 'number', o.number, 'tableId', o.table_id, 'guests', o.guests,
        'requested', t.state = 'bill_requested', 'cooking', exists (select 1 from public.kitchen_tickets k where k.order_id = o.id and k.status not in ('served','cancelled')),
        'total', (select coalesce(sum(i.unit_price * i.quantity), 0) from public.order_items i where i.order_id = o.id and i.voided_at is null)
      ) order by t.state = 'bill_requested' desc, t.state_since), '[]')
      from public.orders o join public.restaurant_tables t on t.id = o.table_id where o.status = 'open'),
    'bills', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'number', b.number, 'tableId', o.table_id, 'total', b.total, 'status', b.status,
        'createdAt', b.created_at, 'paid', (select coalesce(sum(case p.kind when 'payment' then p.amount else -p.amount end), 0) from public.payments p where p.bill_id = b.id)
      ) order by b.status = 'pending' desc, b.created_at desc), '[]')
      from public.bills b join public.orders o on o.id = b.order_id
      where public.restaurant_day(b.created_at) = p_date or (b.status = 'pending' and p_date = public.restaurant_day())))
$$;

create function public.bill_detail(p_bill uuid) returns jsonb
language sql stable set search_path = public, extensions, pg_temp as $$
  select jsonb_build_object('id', b.id, 'number', b.number, 'status', b.status, 'orderId', o.id, 'orderNumber', o.number, 'tableId', o.table_id,
    'guests', o.guests, 'waiter', public.staff_name(o.opened_by), 'cashier', public.staff_name(b.created_by),
    'createdAt', b.created_at, 'paidAt', b.paid_at, 'subtotal', b.subtotal, 'discount', b.discount, 'discountReason', b.discount_reason,
    'serviceCharge', b.service_charge, 'serviceChargePercent', b.service_charge_percent, 'taxPercent', b.tax_percent,
    'cgst', b.cgst, 'sgst', b.sgst, 'roundOff', b.round_off, 'total', b.total, 'voidReason', b.void_reason,
    'lines', (select coalesce(jsonb_agg(l order by l->>'name'), '[]') from (
      select jsonb_build_object('name', i.name, 'size', i.size, 'extras', i.extras, 'price', i.unit_price, 'quantity', sum(i.quantity), 'amount', sum(i.unit_price * i.quantity)) l
      from public.order_items i where i.order_id = o.id and i.voided_at is null group by i.name, i.size, i.extras, i.unit_price) x),
    'payments', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'kind', p.kind, 'method', p.method, 'amount', p.amount,
      'reference', p.reference, 'reason', p.reason, 'at', p.created_at, 'by', public.staff_name(p.recorded_by)) order by p.created_at), '[]') from public.payments p where p.bill_id = b.id),
    'restaurant', (select jsonb_build_object('name', s.legal_name, 'address', s.address, 'gstin', s.gstin, 'footer', s.receipt_footer) from public.restaurant_settings s))
  from public.bills b join public.orders o on o.id = b.order_id where b.id = p_bill
$$;

-- Money received and returned between two days, and what was sold on the bills paid in that time.
create function public.sales_report(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = public, extensions, pg_temp as $$
begin
  perform public.require_role('owner','manager');
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 366 then raise exception 'INVALID_TIME'; end if;
  return (with paid as (
      select b.*, o.guests, o.opened_by from public.bills b join public.orders o on o.id = b.order_id
      where b.paid_at is not null and public.restaurant_day(b.paid_at) between p_from and p_to),
    refunds as (select * from public.payments where kind = 'refund' and public.restaurant_day(created_at) between p_from and p_to),
    sold as (select i.* from public.order_items i join paid on paid.order_id = i.order_id where i.voided_at is null)
    select jsonb_build_object(
      'bills', (select count(*) from paid), 'guests', (select coalesce(sum(guests), 0) from paid),
      'gross', (select coalesce(sum(subtotal), 0) from paid), 'discounts', (select coalesce(sum(discount), 0) from paid),
      'serviceCharge', (select coalesce(sum(service_charge), 0) from paid), 'tax', (select coalesce(sum(cgst + sgst), 0) from paid),
      'billed', (select coalesce(sum(total), 0) from paid), 'refunded', (select coalesce(sum(amount), 0) from refunds),
      'days', (select jsonb_agg(jsonb_build_object('date', d::date,
          'bills', (select count(*) from paid where public.restaurant_day(paid_at) = d::date),
          'total', (select coalesce(sum(total), 0) from paid where public.restaurant_day(paid_at) = d::date),
          'refunded', (select coalesce(sum(amount), 0) from refunds where public.restaurant_day(created_at) = d::date)) order by d)
        from generate_series(p_from, p_to, interval '1 day') d),
      'methods', (select coalesce(jsonb_agg(jsonb_build_object('method', method, 'received', received, 'refunded', refunded) order by received desc), '[]') from (
        select method, sum(amount) filter (where kind = 'payment') received, coalesce(sum(amount) filter (where kind = 'refund'), 0) refunded
        from public.payments where public.restaurant_day(created_at) between p_from and p_to group by method) m),
      'categories', (select coalesce(jsonb_agg(jsonb_build_object('name', category, 'quantity', q, 'amount', a) order by a desc), '[]') from (
        select category, sum(quantity) q, sum(unit_price * quantity) a from sold group by category) c),
      'dishes', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'quantity', q, 'amount', a) order by a desc), '[]') from (
        select name, sum(quantity) q, sum(unit_price * quantity) a from sold group by name order by 3 desc limit 10) n),
      'staff', (select coalesce(jsonb_agg(x order by x->>'name'), '[]') from (
        select jsonb_build_object('id', s.user_id, 'name', s.full_name, 'role', s.role,
          'tables', (select count(*) from public.orders o where o.opened_by = s.user_id and o.status <> 'cancelled' and public.restaurant_day(o.opened_at) between p_from and p_to),
          'orders', (select count(*) from public.kitchen_tickets k where k.status <> 'cancelled' and (k.sent_by = s.user_id or k.handled_by = s.user_id) and public.restaurant_day(k.sent_at) between p_from and p_to),
          'minutes', (select coalesce(floor(sum(extract(epoch from coalesce(a.clock_out, now()) - a.clock_in)) / 60), 0) from public.attendance a where a.staff_id = s.user_id and public.restaurant_day(a.clock_in) between p_from and p_to)) x
        from public.staff s) y)));
end $$;

-- The first screen after signing in. Each role gets only its own parts.
create function public.dashboard() returns jsonb
language plpgsql stable security definer set search_path = public, extensions, pg_temp as $$
declare v_me uuid := public.require_role('owner','manager','receptionist','waiter','kitchen','cashier'); v_day date := public.restaurant_day();
begin
  return jsonb_build_object(
    'date', v_day,
    'clockedInAt', (select clock_in from public.attendance where staff_id = v_me and clock_out is null),
    'myShifts', (select coalesce(jsonb_agg(jsonb_build_object('name', h.name, 'starts', to_char(h.starts,'HH24:MI'), 'ends', to_char(h.ends,'HH24:MI')) order by h.starts), '[]')
      from public.shift_assignments a join public.shifts h on h.id = a.shift_id where a.staff_id = v_me and a.work_date = v_day),
    'reservations', (select jsonb_build_object('count', count(*), 'guests', coalesce(sum(guests), 0), 'toCome', count(*) filter (where status = 'confirmed' and ends_at > now()))
      from public.reservations where status in ('confirmed','seated','completed') and source <> 'walk_in' and public.restaurant_day(starts_at) = v_day),
    'inHouse', (select coalesce(sum(guests), 0) from public.orders where status in ('open','billed')),
    'kitchen', (select jsonb_build_object('new', count(*) filter (where status = 'new'), 'cooking', count(*) filter (where status in ('accepted','preparing')), 'ready', count(*) filter (where status = 'ready'))
      from public.kitchen_tickets where status in ('new','accepted','preparing','ready')),
    'sales', case when public.has_role('owner','manager','cashier') then (select jsonb_build_object(
        'received', coalesce(sum(amount) filter (where kind = 'payment'), 0), 'refunded', coalesce(sum(amount) filter (where kind = 'refund'), 0),
        'paidBills', (select count(*) from public.bills where paid_at is not null and public.restaurant_day(paid_at) = v_day),
        'pending', (select count(*) from public.bills where status = 'pending'), 'pendingAmount', (select coalesce(sum(total), 0) from public.bills where status = 'pending'))
      from public.payments where public.restaurant_day(created_at) = v_day) end,
    'onDuty', case when public.has_role('owner','manager') then (select coalesce(jsonb_agg(jsonb_build_object('name', s.full_name, 'role', s.role, 'since', a.clock_in) order by a.clock_in), '[]')
      from public.attendance a join public.staff s on s.user_id = a.staff_id where a.clock_out is null) end);
end $$;

-- ================================================================ Admin functions

create function public.save_menu_category(p_id uuid, p_name text, p_position integer) returns uuid
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_id uuid; v_slug text := trim(both '-' from regexp_replace(lower(trim(p_name)), '[^a-z0-9]+', '-', 'g'));
begin
  perform public.require_role('owner','manager');
  if p_id is null then insert into public.menu_categories (slug, name, position) values (v_slug, trim(p_name), coalesce(p_position, 0)) returning id into v_id;
  else update public.menu_categories set name = trim(p_name), position = coalesce(p_position, position) where id = p_id returning id into v_id; end if;
  if v_id is null then raise exception 'CANNOT_CHANGE'; end if;
  perform public.log_action('saved', 'menu category', trim(p_name));
  return v_id;
exception when unique_violation then raise exception 'NAME_USED'; when check_violation or not_null_violation then raise exception 'INVALID_DETAILS';
end $$;

create function public.delete_menu_category(p_id uuid) returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_name text;
begin
  perform public.require_role('owner','manager');
  delete from public.menu_categories where id = p_id returning name into v_name;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
  perform public.log_action('deleted', 'menu category', v_name);
exception when foreign_key_violation then raise exception 'CATEGORY_IN_USE';
end $$;

-- p_item: name, categoryId, description, price, diet, allergens[], allergensChecked, available, options[{kind,name,price}]
create function public.save_menu_item(p_id uuid, p_item jsonb) returns uuid
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_id uuid; v_old public.menu_items; v_slug text; o jsonb; n integer := 0;
begin
  perform public.require_role('owner','manager');
  if p_id is null then
    v_slug := trim(both '-' from regexp_replace(lower(trim(p_item->>'name')), '[^a-z0-9]+', '-', 'g'));
    if exists (select 1 from public.menu_items where slug = v_slug and deleted_at is null) then raise exception 'NAME_USED'; end if;
    if v_slug is null or v_slug = '' or exists (select 1 from public.menu_items where slug = v_slug) then
      v_slug := left(coalesce(nullif(v_slug, ''), 'dish'), 60) || '-' || substr(gen_random_uuid()::text, 1, 8);
    end if;
    insert into public.menu_items (category_id, slug, name, description, price, diet, allergens, allergens_checked, available, position)
    values ((p_item->>'categoryId')::uuid, v_slug, trim(p_item->>'name'), coalesce(trim(p_item->>'description'), ''), (p_item->>'price')::integer, p_item->>'diet',
      array(select jsonb_array_elements_text(coalesce(p_item->'allergens', '[]'))), coalesce((p_item->>'allergensChecked')::boolean, false),
      coalesce((p_item->>'available')::boolean, true),
      (select coalesce(max(position), 0) + 1 from public.menu_items where category_id = (p_item->>'categoryId')::uuid)) returning id into v_id;
  else
    select * into v_old from public.menu_items where id = p_id and deleted_at is null for update;
    if not found then raise exception 'CANNOT_CHANGE'; end if;
    update public.menu_items set category_id = (p_item->>'categoryId')::uuid, name = trim(p_item->>'name'), description = coalesce(trim(p_item->>'description'), ''),
      price = (p_item->>'price')::integer, diet = p_item->>'diet', allergens = array(select jsonb_array_elements_text(coalesce(p_item->'allergens', '[]'))),
      allergens_checked = coalesce((p_item->>'allergensChecked')::boolean, false), available = coalesce((p_item->>'available')::boolean, true)
    where id = p_id returning id into v_id;
  end if;
  delete from public.menu_options where item_id = v_id;
  for o in select * from jsonb_array_elements(coalesce(p_item->'options', '[]')) loop
    n := n + 1;
    insert into public.menu_options (item_id, kind, name, price, position) values (v_id, o->>'kind', trim(o->>'name'), (o->>'price')::integer, n);
  end loop;
  perform public.log_action(case when p_id is null then 'added' else 'changed' end, 'dish', trim(p_item->>'name'),
    case when p_id is not null and v_old.price <> (p_item->>'price')::integer then jsonb_build_object('oldPrice', v_old.price, 'newPrice', (p_item->>'price')::integer) else '{}' end);
  return v_id;
exception
  when unique_violation then raise exception 'NAME_USED';
  when check_violation or not_null_violation or foreign_key_violation or invalid_text_representation or numeric_value_out_of_range then raise exception 'INVALID_DETAILS';
end $$;

create function public.set_dish_available(p_id uuid, p_available boolean) returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_name text;
begin
  perform public.require_role('owner','manager');
  update public.menu_items set available = p_available where id = p_id and deleted_at is null returning name into v_name;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
  perform public.log_action(case when p_available then 'put back on' else 'marked as sold out' end, 'dish', v_name);
end $$;

create function public.set_dish_image(p_id uuid, p_url text) returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_name text;
begin
  perform public.require_role('owner','manager');
  update public.menu_items set image_url = p_url, image_credit = '' where id = p_id and deleted_at is null returning name into v_name;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
  perform public.log_action(case when p_url is null then 'removed the photo of' else 'changed the photo of' end, 'dish', v_name);
exception when check_violation then raise exception 'INVALID_DETAILS';
end $$;

create function public.delete_menu_item(p_id uuid) returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_name text;
begin
  perform public.require_role('owner','manager');
  update public.menu_items set deleted_at = now(), available = false where id = p_id and deleted_at is null returning name into v_name;
  if not found then raise exception 'CANNOT_CHANGE'; end if;
  perform public.log_action('deleted', 'dish', v_name);
end $$;

create function public.save_table(p_table text, p_seats integer, p_min integer, p_active boolean) returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  perform public.require_role('owner','manager');
  if not p_active and exists (select 1 from public.restaurant_tables where id = p_table and state <> 'free') then raise exception 'TABLE_OCCUPIED'; end if;
  update public.restaurant_tables set seats = p_seats, min_guests = p_min, active = p_active where id = p_table;
  if not found then raise exception 'UNKNOWN_TABLE'; end if;
  perform public.log_action('changed', 'table', p_table, jsonb_build_object('seats', p_seats, 'minGuests', p_min, 'inService', p_active));
exception when check_violation or not_null_violation then raise exception 'INVALID_DETAILS';
end $$;

create function public.settings_json() returns jsonb
language sql stable set search_path = public, extensions, pg_temp as $$
  select jsonb_build_object('legalName', legal_name, 'address', address, 'gstin', gstin, 'taxPercent', tax_percent,
    'serviceChargePercent', service_charge_percent, 'cashierDiscountPercent', cashier_discount_percent, 'receiptFooter', receipt_footer) from public.restaurant_settings
$$;

create function public.save_settings(p jsonb) returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  perform public.require_role('owner','manager');
  update public.restaurant_settings set legal_name = trim(p->>'legalName'), address = trim(p->>'address'), gstin = upper(trim(p->>'gstin')),
    tax_percent = (p->>'taxPercent')::numeric, service_charge_percent = (p->>'serviceChargePercent')::numeric,
    cashier_discount_percent = (p->>'cashierDiscountPercent')::numeric, receipt_footer = trim(p->>'receiptFooter');
  perform public.log_action('changed', 'settings', '', p - 'address' - 'receiptFooter');
exception when check_violation or not_null_violation or invalid_text_representation or numeric_value_out_of_range then raise exception 'INVALID_DETAILS';
end $$;

create function public.me() returns jsonb
language sql stable set search_path = public, extensions, pg_temp as $$
  select jsonb_build_object('id', user_id, 'name', full_name, 'role', role, 'email', email) from public.staff where user_id = auth.uid() and active
$$;

create function public.team() returns jsonb
language sql stable set search_path = public, extensions, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', user_id, 'name', full_name, 'role', role, 'email', email, 'phone', phone, 'active', active)
    order by active desc, array_position(array['owner','manager','receptionist','waiter','kitchen','cashier'], role), full_name), '[]') from public.staff
$$;

-- Owners manage everyone. Managers manage everyone except owners and managers.
create function public.can_manage(p_role text) returns boolean
language sql stable set search_path = public, extensions, pg_temp as $$
  select public.has_role('owner') or (public.has_role('manager') and p_role not in ('owner','manager'))
$$;

-- p_user is a sign-in account the website's server has just created, or an existing member.
create function public.save_staff(p_user uuid, p_name text, p_role text, p_email text, p_phone text, p_active boolean) returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_old public.staff;
begin
  perform public.require_role('owner','manager');
  -- One change at a time, so two owners cannot remove each other at the same moment.
  perform pg_advisory_xact_lock(hashtext('maison-staff'));
  select * into v_old from public.staff where user_id = p_user;
  if not public.can_manage(p_role) or (v_old.user_id is not null and not public.can_manage(v_old.role)) then raise exception 'NOT_ALLOWED'; end if;
  if v_old.role = 'owner' and v_old.active and (p_role <> 'owner' or not p_active)
    and (select count(*) from public.staff where role = 'owner' and active) = 1 then raise exception 'LAST_OWNER'; end if;
  insert into public.staff (user_id, full_name, role, email, phone, active) values (p_user, trim(p_name), p_role, lower(trim(p_email)), trim(coalesce(p_phone, '')), p_active)
  on conflict (user_id) do update set full_name = excluded.full_name, role = excluded.role, phone = excluded.phone, active = excluded.active;
  perform public.log_action(case when v_old.user_id is null then 'added' else 'changed' end, 'staff', trim(p_name),
    jsonb_build_object('role', p_role, 'active', p_active, 'oldRole', case when v_old.role <> p_role then v_old.role end));
exception when check_violation or not_null_violation or foreign_key_violation then raise exception 'INVALID_DETAILS';
end $$;

create function public.audit_page(p_before bigint) returns jsonb
language sql stable set search_path = public, extensions, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'at', at, 'who', actor_name, 'action', action, 'entity', entity, 'entityId', entity_id, 'details', details) order by id desc), '[]')
  from (select * from public.audit_log where p_before is null or id < p_before order by id desc limit 50) x
$$;

-- For the public floor plan: how many people each table takes. No other details.
create function public.table_seats() returns jsonb
language sql stable set search_path = public, extensions, pg_temp as $$
  select jsonb_object_agg(id, jsonb_build_array(min_guests, seats)) from public.restaurant_tables
$$;

-- ================================================================ Permissions

do $$
declare t text; f regprocedure;
begin
  foreach t in array array['audit_log','menu_categories','menu_items','menu_options','orders','kitchen_tickets','order_items','bill_numbers','bills','payments','shifts','shift_assignments','attendance'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
  -- Supabase lets anyone call new functions by default. Close all of ours, then open the ones needed.
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in (
      'staff_role','has_role','require_role','staff_name','restaurant_day','log_action','menu_json','save_reservation','set_reservation_status','check_in',
      'seat_reservation','seat_walk_in','set_table_state','release_table','send_order','advance_ticket','void_item','bill_amounts','finish_bill','create_bill',
      'void_bill','record_payment','record_refund','clock_in','clock_out','correct_attendance','assign_shift','roster','floor_state','reservation_book','order_items_json',
      'order_detail','order_history','kitchen_board','bill_book','bill_detail','sales_report','dashboard','save_menu_category','delete_menu_category','save_menu_item',
      'set_dish_available','set_dish_image','delete_menu_item','save_table','settings_json','save_settings','me','team','can_manage','save_staff','audit_page','table_seats')
      and p.prokind = 'f' and p.oid not in (select objid from pg_depend where deptype = 'e' and classid = 'pg_proc'::regclass)
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    -- These two are internal steps. Calling them directly would skip a check.
    if f::text !~ '^(public\.)?(log_action|finish_bill)\(' then execute format('grant execute on function %s to authenticated', f); end if;
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

grant usage on schema public to authenticated;
grant select on public.staff, public.restaurant_settings, public.restaurant_tables, public.reservations, public.menu_categories, public.menu_items,
  public.menu_options, public.orders, public.kitchen_tickets, public.order_items, public.bills, public.payments, public.shifts,
  public.shift_assignments, public.attendance, public.audit_log to authenticated;

create policy "staff read themselves, managers read everyone" on public.staff for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role('owner','manager'));
create policy "staff read settings" on public.restaurant_settings for select to authenticated using (public.staff_role() is not null);
create policy "staff read tables" on public.restaurant_tables for select to authenticated using (public.staff_role() is not null);
create policy "front of house reads guest details" on public.reservations for select to authenticated using (public.has_role('owner','manager','receptionist'));
create policy "staff read categories" on public.menu_categories for select to authenticated using (public.staff_role() is not null);
create policy "staff read dishes" on public.menu_items for select to authenticated using (public.staff_role() is not null);
create policy "staff read options" on public.menu_options for select to authenticated using (public.staff_role() is not null);
create policy "service staff read orders" on public.orders for select to authenticated using (public.has_role('owner','manager','waiter','kitchen','cashier'));
create policy "service staff read tickets" on public.kitchen_tickets for select to authenticated using (public.has_role('owner','manager','waiter','kitchen','cashier'));
create policy "service staff read order items" on public.order_items for select to authenticated using (public.has_role('owner','manager','waiter','kitchen','cashier'));
create policy "till reads bills" on public.bills for select to authenticated using (public.has_role('owner','manager','cashier'));
create policy "till reads payments" on public.payments for select to authenticated using (public.has_role('owner','manager','cashier'));
create policy "staff read shifts" on public.shifts for select to authenticated using (public.staff_role() is not null);
create policy "own rota, managers read all" on public.shift_assignments for select to authenticated
  using ((staff_id = (select auth.uid()) and public.staff_role() is not null) or public.has_role('owner','manager'));
create policy "own hours, managers read all" on public.attendance for select to authenticated
  using ((staff_id = (select auth.uid()) and public.staff_role() is not null) or public.has_role('owner','manager'));
create policy "managers read the audit log" on public.audit_log for select to authenticated using (public.has_role('owner','manager'));

-- ================================================================ Live updates

-- Sends only "something changed" to signed-in staff screens, which then ask for fresh data as themselves.
-- No guest or payment details travel over this channel. If it fails, the change itself is still saved.
create function public.notify_staff() returns trigger
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  execute 'select realtime.send($1, ''changed'', ''staff'', true)' using jsonb_build_object('table', tg_table_name);
  return null;
exception when others then return null;
end $$;
revoke all on function public.notify_staff() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['reservations','restaurant_tables','orders','kitchen_tickets','order_items','bills','payments','menu_items','attendance','shift_assignments'] loop
    execute format('create trigger notify_staff after insert or update or delete on public.%I for each statement execute function public.notify_staff()', t);
  end loop;
  if to_regclass('realtime.messages') is not null then
    execute $p$ create policy "active staff hear live updates" on realtime.messages for select to authenticated
      using (realtime.topic() = 'staff' and extension = 'broadcast' and public.staff_role() is not null) $p$;
  end if;
  -- A public folder for dish photos. Only the website's server can upload, after checking the person's role.
  if to_regclass('storage.buckets') is not null then
    execute $p$ insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('menu-images', 'menu-images', true, 4194304, array['image/jpeg','image/png','image/webp','image/avif']) on conflict (id) do nothing $p$;
  end if;
end $$;

commit;
