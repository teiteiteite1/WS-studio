-- Applied on 2026-12-01. Historical data is deliberately retained.
begin;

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

revoke all privileges on table
  public.ws_activity,
  public.ws_insights_activity,
  public.ws_social_accounts,
  public.ws_social_snapshots,
  public.ws_shop_snapshots,
  public.ws_sync_runs,
  public.ws_insights_owners
from anon, authenticated;

revoke execute on function
  public.ws_insights_dashboard(date, date, text),
  public.ws_insights_secret(text),
  public.ws_insights_secret_save(text, text)
from public, anon, authenticated;

commit;
