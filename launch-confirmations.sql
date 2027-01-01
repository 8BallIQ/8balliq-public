-- Apply once to the launch database before deploying launch.cjs.
-- Existing registrations have no work item and will not be emailed again.
BEGIN;
create table launch.confirmations(registration_id uuid primary key references launch.registrations(id) on delete cascade, queued_at timestamptz not null default now(),accepted_at timestamptz,attempts integer not null default 0,try_after timestamptz not null default now()+interval '2 minutes');

revoke all on launch.confirmations from public,launch_signup,launch_sync;

CREATE OR REPLACE FUNCTION launch.register_now(p_email text, p_first text, p_last text, p_country text, p_level text, p_plan text, p_meta jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$ DECLARE rid uuid; BEGIN
IF length(p_first) not between 1 and 60 OR length(p_last) not between 1 and 60 OR length(p_country) not between 2 and 70 OR length(p_level)>65 OR length(p_plan)>32 OR length(p_meta::text)>1024 THEN RAISE EXCEPTION 'Invalid registration'; END IF;
INSERT INTO launch.registrations(email,first_name,last_name,country,playing_level,plan_interest,origin,consent_version,attribution) VALUES(lower(btrim(p_email)),p_first,p_last,p_country,p_level,nullif(p_plan,''),'website','launch-2027-01-v1',p_meta) ON CONFLICT(email) DO NOTHING returning id into rid;
if rid is not null then insert into launch.confirmations(registration_id,attempts) values(rid,1);
else
update launch.confirmations q set attempts=1,try_after=now()+interval '2 minutes' from launch.registrations r where r.email=lower(btrim(p_email)) and q.registration_id=r.id and q.attempts=0 and q.accepted_at is null returning q.registration_id into rid;
end if; return rid; END $function$;

create function launch.mail_retry() returns table(id uuid,email text) language sql security definer set search_path='pg_catalog' as $$
with due as (select registration_id from launch.confirmations where accepted_at is null and try_after<=now() and queued_at>now()-interval '22 hours' and attempts<12 order by try_after limit 2 for update skip locked),
claimed as (update launch.confirmations q set attempts=q.attempts+1,try_after=now()+make_interval(mins=>least(120,2^least(q.attempts,7))::int) from due where q.registration_id=due.registration_id returning q.registration_id)
select r.id,r.email from claimed c join launch.registrations r on r.id=c.registration_id where r.origin='website' $$;

create function launch.mail_accepted(ticket uuid) returns void language sql security definer set search_path='pg_catalog' as $$ update launch.confirmations set accepted_at=now() where registration_id=ticket and accepted_at is null $$;

revoke all on function launch.register_now(text,text,text,text,text,text,jsonb) from public;

grant execute on function launch.register_now(text,text,text,text,text,text,jsonb) to launch_signup;

revoke all on function launch.mail_retry() from public;

grant execute on function launch.mail_retry() to launch_sync;

revoke all on function launch.mail_accepted(uuid) from public;

grant execute on function launch.mail_accepted(uuid) to launch_signup,launch_sync;
COMMIT;
