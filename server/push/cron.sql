-- מפעיל את התזכורות כל חמש דקות. PROJECT_URL מוחלף בכתובת הפרויקט בזמן ההתקנה
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule('physics-push-remind', '*/5 * * * *', $$
  select net.http_post(
    url := 'PROJECT_URL/functions/v1/physics-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || cron_secret),
    body := '{"action":"remind"}'::jsonb
  ) from physics_push.config
$$);
