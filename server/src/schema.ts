/*
 * Courtly schema. Idempotent DDL, run on every boot.
 *
 * Money is integer EGP (whole pounds) everywhere — no floats near prices.
 * The no-double-book guarantee rests on three layers:
 *   1. SELECT ... FOR UPDATE on the slot row inside a transaction
 *      (contenders serialise on the row lock; losers re-read 'booked').
 *   2. A partial unique index: at most one CONFIRMED booking per slot.
 *   3. A unique index on holds(slot_id): at most one live hold per slot.
 * Layers 2–3 turn any future application bug into a loud constraint
 * error instead of a silent double booking.
 */
export const SCHEMA = `
create table if not exists users (
  id text primary key,
  name text not null,
  email text not null unique,
  password_hash text not null,
  phone text,
  role text not null default 'player' check (role in ('player','admin')),
  level double precision check (level is null or (level >= 1 and level <= 7)),
  preferred_side text check (preferred_side is null or preferred_side in ('left','right','both')),
  created_at timestamptz not null default now()
);

create table if not exists venues (
  id text primary key,
  name text not null,
  city text not null,
  area text not null default '',
  address text not null default '',
  description text not null default '',
  image_url text,
  amenities jsonb not null default '[]'::jsonb,
  rating double precision not null default 4.5,
  lat double precision,
  lng double precision,
  open_hour integer not null default 7 check (open_hour >= 0 and open_hour < 24),
  close_hour integer not null default 24 check (close_hour > 0 and close_hour <= 24),
  tz text not null default 'Africa/Cairo',
  created_at timestamptz not null default now()
);

create table if not exists courts (
  id text primary key,
  venue_id text not null references venues(id) on delete cascade,
  name text not null,
  type text not null default 'outdoor' check (type in ('indoor','outdoor')),
  surface text not null default 'panoramic',
  price_offpeak integer not null check (price_offpeak >= 0),
  price_peak integer not null check (price_peak >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists courts_venue on courts (venue_id);

create table if not exists slots (
  id text primary key,
  court_id text not null references courts(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  price integer not null,
  is_peak boolean not null default false,
  status text not null default 'open' check (status in ('open','held','booked'))
);
create unique index if not exists slots_unique on slots (court_id, starts_at);
create index if not exists slots_day on slots (starts_at);

create table if not exists holds (
  id text primary key,
  slot_id text not null references slots(id) on delete cascade,
  user_id text references users(id) on delete cascade,
  holder text not null default '',
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create unique index if not exists holds_one_per_slot on holds (slot_id);
create index if not exists holds_expiry on holds (expires_at);

create table if not exists bookings (
  id text primary key,
  slot_id text not null references slots(id) on delete cascade,
  court_id text not null references courts(id) on delete cascade,
  user_id text references users(id) on delete set null,
  player_name text not null default '',
  reference text not null unique,
  status text not null default 'confirmed' check (status in ('confirmed','cancelled')),
  price integer not null default 0,
  discount integer not null default 0,
  total integer not null default 0,
  promo_code text,
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid','paid','refunded','partially_refunded')),
  refund_percent integer not null default 0,
  refund_amount integer not null default 0,
  refund_status text not null default 'none'
    check (refund_status in ('none','not_applicable','refunded','partially_refunded')),
  created_at timestamptz not null default now(),
  cancelled_at timestamptz
);
create unique index if not exists bookings_one_confirmed_per_slot
  on bookings (slot_id) where status = 'confirmed';
create index if not exists bookings_user on bookings (user_id, created_at desc);

create table if not exists waitlist (
  id text primary key,
  slot_id text not null references slots(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  status text not null default 'waiting'
    check (status in ('waiting','promoted','expired','cancelled')),
  created_at timestamptz not null default now()
);
create unique index if not exists waitlist_one_waiting
  on waitlist (slot_id, user_id) where status = 'waiting';
create index if not exists waitlist_slot on waitlist (slot_id, status, created_at);

create table if not exists promo_codes (
  code text primary key,
  percent_off integer not null check (percent_off > 0 and percent_off <= 100),
  max_discount integer,
  min_total integer not null default 0,
  max_uses integer,
  used_count integer not null default 0,
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists payments (
  id text primary key,
  booking_id text not null references bookings(id) on delete cascade,
  user_id text references users(id) on delete set null,
  method text not null check (method in ('card','wallet','cash')),
  amount integer not null check (amount >= 0),
  status text not null default 'pending'
    check (status in ('pending','paid','failed','refunded')),
  idempotency_key text,
  gateway_ref text,
  refund_amount integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists payments_idempotency
  on payments (user_id, idempotency_key) where idempotency_key is not null;
create index if not exists payments_booking on payments (booking_id);
create index if not exists payments_user on payments (user_id, created_at desc);

create table if not exists notifications (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null default '',
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user on notifications (user_id, created_at desc);

create table if not exists open_games (
  id text primary key,
  booking_id text not null unique references bookings(id) on delete cascade,
  host_user_id text not null references users(id) on delete cascade,
  needed_players integer not null check (needed_players >= 1 and needed_players <= 3),
  level double precision check (level is null or (level >= 1 and level <= 7)),
  note text not null default '',
  status text not null default 'open' check (status in ('open','full','closed','cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists open_game_requests (
  id text primary key,
  game_id text not null references open_games(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  unique (game_id, user_id)
);
create index if not exists open_game_requests_game on open_game_requests (game_id, status);
`;
