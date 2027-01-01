BEGIN;
CREATE FUNCTION launch.claim_owner_attributed(ticket uuid)
RETURNS TABLE(id uuid,email text,first_name text,last_name text,country text,playing_level text,plan_interest text,registered text,is_test boolean,attribution jsonb)
LANGUAGE sql SECURITY DEFINER SET search_path TO 'pg_catalog'
AS $$
  SELECT c.*, r.attribution
  FROM launch.claim_owner($1) AS c
  JOIN launch.registrations AS r ON r.id = c.id
$$;
REVOKE ALL ON FUNCTION launch.claim_owner_attributed(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION launch.claim_owner_attributed(uuid) TO launch_sync;
COMMIT;
