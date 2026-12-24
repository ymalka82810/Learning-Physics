-- הטבלאות של שולח ההתראות, בסכמה משלהן כדי לא להתערבב במה שכבר יש בפרויקט.
-- הסכמה לא חשופה ב־API של Supabase, ורק הפונקציה ניגשת אליה.
create schema if not exists physics_push;

create table if not exists physics_push.config (
  one boolean primary key default true check (one),
  public_key text not null,
  private_key text not null,
  cron_secret text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
);
-- מכשיר שהדליקו בו התראות. class_id: הכיתה שלומדים בה, teaches: הכיתות שמלמדים, head: מנהל האתר
create table if not exists physics_push.devices (
  endpoint text primary key,
  uid text not null,
  p256dh text not null,
  auth text not null,
  class_id text,
  teaches text[] not null default '{}',
  head boolean not null default false,
  kinds text[] not null
);
-- מטלות ומבחנים שעוד צריך להודיע עליהם. sent: התזכורת האחרונה שנשלחה
create table if not exists physics_push.items (
  class_id text not null,
  kind text not null,
  id text not null,
  title text not null,
  opens timestamptz,
  due timestamptz,
  announced boolean not null default false,
  sent int not null default -1,
  primary key (class_id, id)
);
-- מי כבר הגיש, ולכן לא מקבל תזכורת
create table if not exists physics_push.done (
  class_id text not null,
  item_id text not null,
  uid text not null,
  at timestamptz not null default now(),
  primary key (class_id, item_id, uid)
);
-- על מה כבר נשלחה התראה, כדי שאותו דבר לא יישלח פעמיים
create table if not exists physics_push.sent (
  key text primary key,
  uid text not null,
  at timestamptz not null default now()
);
alter table physics_push.config enable row level security;
alter table physics_push.devices enable row level security;
alter table physics_push.items enable row level security;
alter table physics_push.done enable row level security;
alter table physics_push.sent enable row level security;
