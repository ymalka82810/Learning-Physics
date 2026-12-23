-- הטבלאות של שולח ההתראות, בסכמה משלהן כדי לא להתערבב במה שכבר יש בפרויקט.
-- הסכמה לא חשופה ב־API של Supabase, ורק הפונקציה ניגשת אליה.
create schema if not exists physics_push;

create table if not exists physics_push.config (
  one boolean primary key default true check (one),
  public_key text not null,
  private_key text not null,
  cron_secret text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
);
create table if not exists physics_push.devices (
  endpoint text primary key,
  uid text not null,
  p256dh text not null,
  auth text not null,
  class_id text,
  teaches text[] not null default '{}'
);
create table if not exists physics_push.tasks (
  class_id text not null,
  task_id text not null,
  title text not null,
  due timestamptz not null,
  sent int not null default -1,
  primary key (class_id, task_id)
);
create table if not exists physics_push.done (
  class_id text not null,
  task_id text not null,
  uid text not null,
  primary key (class_id, task_id, uid)
);
create table if not exists physics_push.misses (
  class_id text not null,
  task_id text not null,
  uid text not null,
  at bigint not null,
  primary key (class_id, task_id, uid)
);
alter table physics_push.config enable row level security;
alter table physics_push.devices enable row level security;
alter table physics_push.tasks enable row level security;
alter table physics_push.done enable row level security;
alter table physics_push.misses enable row level security;

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- כל חמש דקות. PROJECT_URL מוחלף בכתובת הפרויקט בזמן ההתקנה
select cron.schedule('physics-push-remind', '*/5 * * * *', $$
  select net.http_post(
    url := 'PROJECT_URL/functions/v1/physics-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || cron_secret),
    body := '{"action":"remind"}'::jsonb
  ) from physics_push.config
$$);
