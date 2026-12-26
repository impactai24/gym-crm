-- Gym Manager (multi-gym): run this once in Supabase (SQL Editor -> New query -> paste -> Run).
-- Safe to run again: it only creates what is missing.
--
-- One Supabase project holds every gym. Each row of member data carries gym_id, and the website's
-- server always filters by the signed-in gym, so one gym can never see another gym's members.
-- Row Level Security is ON with no policies: the browser can never read these tables. Only the
-- website's server reads and writes them, with the service-role key kept in Vercel.
-- Every table starts with gym so it can share a Supabase project with other apps (for example CreateVerse).

-- One row per gym, added by the super admin. Also holds the gym's own settings.
create table if not exists gyms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null default '',
  address text not null default '',
  -- Number members can call (shown on receipts). The gym owner can change it.
  phone text not null default '',
  -- The gym's WhatsApp number. Set by the super admin only.
  whatsapp_phone text not null default '',
  -- 'suspended' blocks the gym's logins until the super admin turns it back on.
  status text not null default 'active' check (status in ('active', 'suspended')),
  -- Until when the gym has paid for the software (super admin's own record).
  paid_till date,
  admin_notes text not null default '',
  reminder_days integer not null default 2 check (reminder_days between 0 and 30),
  expiring_tpl text not null default '',
  expired_tpl text not null default '',
  dues_tpl text not null default '',
  receipt_tpl text not null default '',
  -- Highest receipt number this gym has given, so a deleted payment's number is never reused.
  last_receipt_no integer not null default 0,
  created_at timestamptz not null default now()
);

-- People who can sign in to a gym (the owner, and any manager the super admin adds).
-- They sign in with their mobile number and a password; the password is stored only as a scrypt hash.
create table if not exists gym_users (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references gyms (id) on delete cascade,
  name text not null,
  phone text not null,
  -- 'owner' can do everything; 'manager' cannot delete, or change settings and plan prices.
  role text not null default 'manager' check (role in ('owner', 'manager')),
  password_hash text not null,
  active boolean not null default true,
  -- Goes up when the password is reset, which signs that person out everywhere.
  session_version integer not null default 1,
  -- Not used any more: wrong tries are kept in gym_login_tries.
  failed_logins integer not null default 0,
  locked_until timestamptz,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);
-- Added later: roles. Runs once, when the column is new: each gym's first login is its owner, any other is a
-- manager. The super admin can change this on the gym's page.
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'gym_users' and column_name = 'role') then
    alter table gym_users add column role text not null default 'manager' check (role in ('owner', 'manager'));
    update gym_users set role = 'owner'
      where id in (select distinct on (gym_id) id from gym_users order by gym_id, created_at, id);
  end if;
end
$$;
create unique index if not exists gym_users_phone_key on gym_users (phone);
create index if not exists gym_users_gym_idx on gym_users (gym_id);

-- Plans with their normal price, e.g. "1 Month" = 1 month, Rs 600.
create table if not exists gym_plans (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references gyms (id) on delete cascade,
  name text not null,
  duration_value integer not null check (duration_value > 0),
  duration_unit text not null check (duration_unit in ('day', 'month')),
  price integer not null check (price >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists gym_plans_gym_idx on gym_plans (gym_id);

-- A member is known by their 10-digit mobile number, once per gym (the same person can join two gyms).
create table if not exists gym_members (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references gyms (id) on delete cascade,
  name text not null,
  phone text not null,
  gender text not null default '',
  dob date,
  address text not null default '',
  emergency_phone text not null default '',
  notes text not null default '',
  photo_path text,
  joined_on date not null default current_date,
  left_on date,
  created_at timestamptz not null default now()
);
create unique index if not exists gym_members_gym_phone_key on gym_members (gym_id, phone);

-- One row per admission or renewal. list_price = plan price x quantity; final_price = what was agreed
-- (list_price - final_price is the discount). admission_fee is charged once, on joining.
create table if not exists gym_memberships (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references gyms (id) on delete cascade,
  member_id uuid not null references gym_members (id) on delete cascade,
  plan_id uuid references gym_plans (id) on delete set null,
  plan_name text not null,
  quantity integer not null default 1 check (quantity > 0),
  start_date date not null,
  end_date date not null,
  list_price integer not null check (list_price >= 0),
  final_price integer not null check (final_price >= 0),
  admission_fee integer not null default 0 check (admission_fee >= 0),
  kind text not null default 'new' check (kind in ('new', 'renewal')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);
create index if not exists gym_memberships_gym_idx on gym_memberships (gym_id);
create index if not exists gym_memberships_member_idx on gym_memberships (member_id);

-- Money received. A membership can be paid in parts; balance = final_price + admission_fee - payments.
create table if not exists gym_payments (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references gyms (id) on delete cascade,
  member_id uuid not null references gym_members (id) on delete cascade,
  membership_id uuid references gym_memberships (id) on delete cascade,
  amount integer not null check (amount > 0),
  mode text not null check (mode in ('cash', 'upi', 'card', 'bank')),
  paid_on date not null,
  receipt_no integer not null,
  note text not null default '',
  created_at timestamptz not null default now()
);
create unique index if not exists gym_payments_receipt_key on gym_payments (gym_id, receipt_no);
create index if not exists gym_payments_gym_paid_on_idx on gym_payments (gym_id, paid_on);
create index if not exists gym_payments_member_idx on gym_payments (member_id);

-- Payments on a plan never add up to more than its price. The website checks this too, but two phones
-- saving at the same moment would both pass; locking the plan's row here makes the second one wait and see the first.
create or replace function gym_payment_within_due() returns trigger
language plpgsql set search_path = public as $$
declare
  total bigint;
  paid bigint;
begin
  if new.membership_id is null then
    return new;
  end if;
  select final_price::bigint + admission_fee into total from gym_memberships where id = new.membership_id for update;
  select coalesce(sum(amount), 0) into paid from gym_payments where membership_id = new.membership_id;
  if paid + new.amount > total then
    raise exception 'payment_over_due';
  end if;
  return new;
end
$$;
drop trigger if exists gym_payment_within_due on gym_payments;
create trigger gym_payment_within_due before insert on gym_payments
  for each row execute function gym_payment_within_due();

-- Every deleted payment, with who deleted it. The member may be gone too, so their name is written out here.
create table if not exists gym_deleted_payments (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references gyms (id) on delete cascade,
  receipt_no integer not null,
  amount integer not null,
  mode text not null,
  paid_on date not null,
  member_name text not null,
  -- What was deleted: the payment alone, or the plan or member it belonged to.
  deleted_with text not null check (deleted_with in ('payment', 'plan', 'member')),
  deleted_by text not null,
  created_at timestamptz not null default now()
);
create unique index if not exists gym_deleted_payments_receipt_key on gym_deleted_payments (gym_id, receipt_no);

-- Each WhatsApp message sent from the software, so nobody is reminded twice by mistake.
create table if not exists gym_reminders (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references gyms (id) on delete cascade,
  member_id uuid not null references gym_members (id) on delete cascade,
  membership_id uuid references gym_memberships (id) on delete cascade,
  kind text not null check (kind in ('expiring', 'expired', 'dues', 'receipt')),
  sent_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists gym_reminders_gym_idx on gym_reminders (gym_id);
create index if not exists gym_reminders_member_idx on gym_reminders (member_id);

-- One row per member per day they came.
create table if not exists gym_attendance (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references gyms (id) on delete cascade,
  member_id uuid not null references gym_members (id) on delete cascade,
  day date not null,
  created_at timestamptz not null default now()
);
create unique index if not exists gym_attendance_once_key on gym_attendance (gym_id, member_id, day);
create index if not exists gym_attendance_gym_day_idx on gym_attendance (gym_id, day);
create index if not exists gym_attendance_member_idx on gym_attendance (member_id);

-- Changes made to a plan after it was sold: days added or cut, a pause, a move to another plan.
create table if not exists gym_plan_changes (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references gyms (id) on delete cascade,
  member_id uuid not null references gym_members (id) on delete cascade,
  membership_id uuid not null references gym_memberships (id) on delete cascade,
  kind text not null check (kind in ('add', 'cut', 'pause', 'switch')),
  days integer not null,
  from_date date,
  to_date date,
  old_end date not null,
  new_end date not null,
  note text not null default '',
  -- The same on every row of one "add days to everyone", so a retry never adds twice.
  batch text,
  created_at timestamptz not null default now()
);
create index if not exists gym_plan_changes_gym_idx on gym_plan_changes (gym_id);
create index if not exists gym_plan_changes_member_idx on gym_plan_changes (member_id);
create index if not exists gym_plan_changes_membership_idx on gym_plan_changes (membership_id);

-- Money the gym spent (rent, salary, electricity...).
create table if not exists gym_expenses (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references gyms (id) on delete cascade,
  category text not null,
  amount integer not null check (amount > 0),
  mode text not null check (mode in ('cash', 'upi', 'card', 'bank')),
  spent_on date not null,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists gym_expenses_gym_spent_on_idx on gym_expenses (gym_id, spent_on);

-- People who asked about joining and need a call back.
create table if not exists gym_enquiries (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references gyms (id) on delete cascade,
  name text not null,
  phone text not null,
  note text not null default '',
  follow_up_on date,
  status text not null default 'open' check (status in ('open', 'joined', 'lost')),
  created_at timestamptz not null default now()
);
create index if not exists gym_enquiries_gym_idx on gym_enquiries (gym_id);

-- Added later: two more messages, for members who stopped coming and for birthdays.
alter table gyms add column if not exists absent_tpl text not null default '';
alter table gyms add column if not exists birthday_tpl text not null default '';
-- Marking attendance is the gym's own choice (Settings). Off hides it everywhere.
alter table gyms add column if not exists attendance_on boolean not null default false;
alter table gym_reminders drop constraint if exists gym_reminders_kind_check;
alter table gym_reminders add constraint gym_reminders_kind_check check (kind in ('expiring', 'expired', 'dues', 'receipt', 'absent', 'birthday'));

-- Wrong sign-in tries of the last 15 minutes, for gym logins and the super admin. Counted per device or
-- internet address, so a stranger's wrong tries never lock the owner's own phone.
create table if not exists gym_login_tries (
  id uuid primary key default gen_random_uuid(),
  -- The gym_users id, or 'super'.
  login text not null,
  -- A keyed hash of the device or the address, never the address itself.
  source text not null,
  -- True for a phone or computer that has signed in to this login before.
  known boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists gym_login_tries_login_idx on gym_login_tries (login, created_at);

-- Sign-ins ended with "Sign out" before they ran out, so a copied login cookie stops working too.
create table if not exists gym_ended_sessions (
  id uuid primary key default gen_random_uuid(),
  -- The random id inside the login cookie. It cannot be used to sign in.
  session text not null,
  -- After this the cookie would not work anyway, so the row is removed.
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create unique index if not exists gym_ended_sessions_session_key on gym_ended_sessions (session);

alter table gym_ended_sessions enable row level security;
alter table gym_login_tries enable row level security;
alter table gym_deleted_payments enable row level security;
alter table gym_attendance enable row level security;
alter table gym_plan_changes enable row level security;
alter table gym_expenses enable row level security;
alter table gym_enquiries enable row level security;
alter table gyms enable row level security;
alter table gym_users enable row level security;
alter table gym_plans enable row level security;
alter table gym_members enable row level security;
alter table gym_memberships enable row level security;
alter table gym_payments enable row level security;
alter table gym_reminders enable row level security;

-- Numbers for the super admin's gym list, worked out in the database so the list stays fast with
-- many gyms. security_invoker makes the view obey the tables' RLS, so the browser still can't read it.
create or replace view gym_stats with (security_invoker = true) as
select
  g.id as gym_id,
  (select count(*) from gym_members m where m.gym_id = g.id and m.left_on is null) as members,
  (select count(distinct ms.member_id)
     from gym_memberships ms join gym_members m on m.id = ms.member_id
     where ms.gym_id = g.id and m.left_on is null
       and ms.end_date >= (now() at time zone 'Asia/Kolkata')::date) as active_members,
  (select coalesce(sum(p.amount), 0) from gym_payments p
     where p.gym_id = g.id
       and p.paid_on >= date_trunc('month', now() at time zone 'Asia/Kolkata')::date) as month_collection,
  (select max(p.created_at) from gym_payments p where p.gym_id = g.id) as last_payment_at
from gyms g;
revoke all on gym_stats from anon, authenticated;

-- Only the website's server may use these tables. New Supabase projects no longer give access to
-- new tables by themselves, so the server's role gets it here and the public roles are shut out.
grant usage on schema public to service_role;
grant select, insert, update, delete on gyms, gym_users, gym_plans, gym_members, gym_memberships, gym_payments, gym_reminders,
  gym_attendance, gym_plan_changes, gym_expenses, gym_enquiries to service_role;
-- The website can add to the list of deleted payments and take back a half-made entry, never edit one.
grant select, insert, delete on gym_deleted_payments to service_role;
revoke all on gym_deleted_payments from anon, authenticated;
grant select, insert, update, delete on gym_login_tries to service_role;
grant select, insert, update, delete on gym_ended_sessions to service_role;
revoke all on gym_ended_sessions from anon, authenticated;
grant select on gym_stats to service_role;
revoke all on gym_login_tries from anon, authenticated;
revoke all on gyms, gym_users, gym_plans, gym_members, gym_memberships, gym_payments, gym_reminders,
  gym_attendance, gym_plan_changes, gym_expenses, gym_enquiries from anon, authenticated;

-- Private bucket for member photos, one folder per gym (served through the website after login, never public).
insert into storage.buckets (id, name, public)
values ('gym-member-photos', 'gym-member-photos', false)
on conflict (id) do nothing;
