BEGIN;

create table launch.owner_alerts(registration_id uuid primary key references launch.registrations(id) on delete cascade,queued_at timestamptz not null default now(),accepted_at timestamptz,attempts int not null default 0,try_after timestamptz not null default now()+interval '2 minutes',is_test boolean not null default false);

revoke all on launch.owner_alerts from public,launch_signup,launch_sync;

create function launch.queue_owner() returns trigger language plpgsql security definer set search_path='pg_catalog' as $$begin insert into launch.owner_alerts(registration_id) values(new.registration_id) on conflict do nothing; return new; end$$;

revoke all on function launch.queue_owner() from public;

create trigger queue_owner after insert on launch.confirmations for each row execute function launch.queue_owner();

create function launch.claim_owner(ticket uuid) returns table(id uuid,email text,first_name text,last_name text,country text,playing_level text,plan_interest text,registered text,is_test boolean) language sql security definer set search_path='pg_catalog' as $$
with due as (select registration_id from launch.owner_alerts where accepted_at is null and queued_at>now()-interval '22 hours' and attempts<12 and ((ticket is null and try_after<=now()) or (registration_id=ticket and attempts=0)) order by try_after limit 1 for update skip locked),
claimed as (update launch.owner_alerts q set attempts=q.attempts+1,try_after=now()+make_interval(mins=>least(120,2^least(q.attempts+1,7))::int) from due where q.registration_id=due.registration_id returning q.registration_id,q.is_test)
select r.id,r.email,r.first_name,r.last_name,r.country,r.playing_level,r.plan_interest,to_char(r.created_at at time zone 'Australia/Perth','DD Mon YYYY, HH24:MI')||' AWST',c.is_test from claimed c join launch.registrations r on r.id=c.registration_id where r.origin='website' $$;

create function launch.owner_accepted(ticket uuid) returns void language sql security definer set search_path='pg_catalog' as $$update launch.owner_alerts set accepted_at=now() where registration_id=ticket and accepted_at is null$$;

revoke all on function launch.claim_owner(uuid),launch.owner_accepted(uuid) from public;

grant execute on function launch.claim_owner(uuid),launch.owner_accepted(uuid) to launch_sync;

revoke execute on function launch.pending(),launch.ack(uuid[]) from launch_sync;

COMMIT;
