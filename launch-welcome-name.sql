BEGIN;
CREATE OR REPLACE FUNCTION launch.welcome_retry()
 RETURNS TABLE(id uuid, email text, first_name text)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
with due as (select registration_id from launch.confirmations where accepted_at is null and try_after<=now() and queued_at>now()-interval '22 hours' and attempts<12 order by try_after limit 2 for update skip locked),
claimed as (update launch.confirmations q set attempts=q.attempts+1,try_after=now()+make_interval(mins=>least(120,2^least(q.attempts,7))::int) from due where q.registration_id=due.registration_id returning q.registration_id)
select r.id,r.email,r.first_name from claimed c join launch.registrations r on r.id=c.registration_id where r.origin='website' $function$
;
revoke all on function launch.welcome_retry() from public;
grant execute on function launch.welcome_retry() to launch_sync;
COMMIT;
