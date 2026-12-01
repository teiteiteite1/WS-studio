-- INSIGHT was closed on 2026-12-01. Keep the named job for reversible recovery,
-- but ensure schema replays do not resume follower acquisition.
do $retire_schedule$
declare insights_job_id bigint;
begin
  select jobid into insights_job_id
  from cron.job
  where jobname = 'ws-insights-followers';

  if insights_job_id is not null then
    perform cron.alter_job(job_id := insights_job_id, active := false);
  end if;
end $retire_schedule$;
