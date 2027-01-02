BEGIN;

CREATE TABLE launch.form_visits (
 visit_hash bytea primary key, opened_day date not null,
 ad text not null check(ad in ('AD01','AD02','AD03','AD04','Other','Untagged')),
 step smallint not null check(step between 1 and 4)
);

REVOKE ALL ON launch.form_visits FROM PUBLIC,launch_signup,launch_sync;

CREATE INDEX form_visits_day_idx ON launch.form_visits(opened_day);

CREATE FUNCTION launch.record_form_visit(token uuid, bucket text, stage int)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
 INSERT INTO launch.form_visits(visit_hash,opened_day,ad,step)
 VALUES (sha256(uuid_send(token)),(now() AT TIME ZONE 'Australia/Perth')::date,bucket,stage)
 ON CONFLICT(visit_hash) DO UPDATE SET step=excluded.step WHERE form_visits.step<excluded.step
$$;

REVOKE ALL ON FUNCTION launch.record_form_visit(uuid,text,int) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION launch.record_form_visit(uuid,text,int) TO launch_signup;

CREATE FUNCTION launch.form_summary(d date) RETURNS jsonb
LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
 SELECT coalesce(jsonb_agg(to_jsonb(t) order by ad),'[]'::jsonb) FROM (
 SELECT ad,count(*) AS views,count(*) filter(where step>=2) AS starts,
 count(*) filter(where step=2) AS abandoned,count(*) filter(where step=3) AS repeats,
 count(*) filter(where step=4) AS signups
 FROM launch.form_visits WHERE opened_day=d GROUP BY ad) t
$$;

REVOKE ALL ON FUNCTION launch.form_summary(date) FROM PUBLIC;

CREATE FUNCTION launch.daily_marketing_funnel() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE report jsonb; d date;
BEGIN
 report:=launch.daily_marketing();
 IF report IS NULL THEN RETURN NULL; END IF;
 d:=(report->>'day')::date;
 BEGIN
  DELETE FROM launch.form_visits WHERE opened_day < d-28;
  IF NOT (report ? 'funnel') THEN
   report:=report||jsonb_build_object('funnel',launch.form_summary(d));
   UPDATE launch.marketing_reports SET snapshot=report WHERE report_day=d AND accepted_at IS NULL;
  END IF;
 EXCEPTION WHEN OTHERS THEN
  RETURN launch.daily_marketing();
 END;
 RETURN report;
END $$;

REVOKE ALL ON FUNCTION launch.daily_marketing_funnel() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION launch.daily_marketing_funnel() TO launch_sync;

COMMIT;
