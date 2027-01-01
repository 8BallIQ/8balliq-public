BEGIN;
CREATE TABLE launch.marketing_reports (
 report_day date PRIMARY KEY, snapshot jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), accepted_at timestamptz
);
REVOKE ALL ON launch.marketing_reports FROM PUBLIC, launch_sync, launch_signup;
CREATE FUNCTION launch.daily_marketing() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $body$
DECLARE target date := (now() AT TIME ZONE 'Australia/Perth')::date - 1;
BEGIN
 INSERT INTO launch.marketing_reports(report_day,snapshot)
 SELECT target,to_jsonb(metrics) FROM (
WITH x AS (
 SELECT (now() AT TIME ZONE 'Australia/Perth')::date cutoff
), b AS (
 SELECT cutoff-(r.created_at AT TIME ZONE 'Australia/Perth')::date d, extract(hour from r.created_at AT TIME ZONE 'Australia/Perth')::int h,
 CASE lower(trim(country)) WHEN 'usa' THEN 'United States' WHEN 'us' THEN 'United States' WHEN 'uk' THEN 'United Kingdom' WHEN 'united kingdom' THEN 'United Kingdom' WHEN 'scotland' THEN 'United Kingdom' WHEN 'aussie' THEN 'Australia' ELSE coalesce(nullif(trim(country),''),'Unknown') END country,
 coalesce(nullif(trim(playing_level),''),'Unknown') lvl, coalesce(nullif(trim(plan_interest),''),'Unspecified') plan,
 origin='website' web, lower(attribution->>'content') ad, lower(attribution->>'source') src,
 c.accepted_at IS NOT NULL welcome,o.accepted_at IS NOT NULL alert,c.attempts ca,o.attempts oa
 FROM launch.registrations r CROSS JOIN x LEFT JOIN launch.confirmations c ON c.registration_id=r.id LEFT JOIN launch.owner_alerts o ON o.registration_id=r.id
 WHERE r.created_at < (cutoff::timestamp AT TIME ZONE 'Australia/Perth') AND NOT coalesce(o.is_test,false) AND lower(email) NOT IN ('dan+utm20270101@8balliq.com','dan+pixel20270101@8balliq.com') AND coalesce(r.attribution->>'campaign','') NOT LIKE 'qa!_%' ESCAPE '!'
), groups AS (
 SELECT k,v,count(*) FILTER(WHERE d=1) yesterday,count(*) FILTER(WHERE d<=7) week,count(*) total
 FROM b CROSS JOIN LATERAL (VALUES
 ('country',country),('level',lvl),('plan',plan),('hour',h::text),
 ('ad',CASE WHEN NOT web THEN 'Original form' WHEN ad IN ('ad01_getting_better','ad02_tennis','ad03_iq_engine','ad04_break_run') THEN left(ad,4) WHEN ad IS NOT NULL THEN 'Other tag' ELSE 'No ad tag' END),
 ('source',CASE WHEN NOT web THEN 'Original form' WHEN src IN ('ig','instagram') THEN 'Instagram' WHEN src IN ('fb','facebook') THEN 'Facebook' WHEN src IS NULL THEN 'Unknown' ELSE 'Other' END)
 ) m(k,v) GROUP BY k,v
)
SELECT cutoff-1 AS day,to_char(cutoff-1,'FMDD Mon YYYY') report_date,
 (SELECT json_agg(g ORDER BY k,total DESC,v) FROM groups g) breakdown,
 ARRAY(SELECT (SELECT count(*) FROM b WHERE d=n) FROM generate_series(14,1,-1) n) trend,
 (SELECT json_build_array(count(*),max(d),count(*) FILTER(WHERE welcome),count(*) FILTER(WHERE alert),count(*) FILTER(WHERE ca>1 OR oa>1),count(*) FILTER(WHERE ca IS NULL OR oa IS NULL),count(*) FILTER(WHERE NOT welcome OR NOT alert)) FROM b WHERE web) health,
 (SELECT max(d) FROM b) history FROM x
 ) AS metrics ON CONFLICT DO NOTHING;
 RETURN (SELECT snapshot FROM launch.marketing_reports WHERE report_day=target AND accepted_at IS NULL);
END
$body$;
CREATE FUNCTION launch.marketing_accepted(target date) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $body$
 UPDATE launch.marketing_reports SET accepted_at=now() WHERE report_day=target AND accepted_at IS NULL AND report_day=(now() AT TIME ZONE 'Australia/Perth')::date-1
$body$;
REVOKE ALL ON FUNCTION launch.daily_marketing(),launch.marketing_accepted(date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION launch.daily_marketing(),launch.marketing_accepted(date) TO launch_sync;
COMMIT;
