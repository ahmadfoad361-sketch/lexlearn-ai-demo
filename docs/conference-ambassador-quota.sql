-- Dedicated quotas; no grading tables touched. No access by browser roles.
create table if not exists public.lex_ambassador_quota (
 bucket text not null, window_start timestamptz not null, calls integer not null default 0 check(calls>=0), primary key(bucket,window_start)
);
alter table public.lex_ambassador_quota enable row level security;
revoke all on public.lex_ambassador_quota from public, anon, authenticated;
grant select,insert,update,delete on public.lex_ambassador_quota to service_role;
create or replace function public.lex_ambassador_reserve(p_bucket text,p_limit integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare d timestamptz:=date_trunc('day', now() at time zone 'UTC') at time zone 'UTC';
h timestamptz:=date_trunc('hour',now() at time zone 'UTC') at time zone 'UTC'; n integer; m integer;
begin
 if p_bucket !~ '^[a-f0-9]{64}$' or p_limit not between 1 and 60 then return false; end if;
 insert into public.lex_ambassador_quota(bucket,window_start) values('global',d) on conflict do nothing;
 select calls into n from public.lex_ambassador_quota where bucket='global' and window_start=d for update;
 if n>=p_limit then return false; end if;
 insert into public.lex_ambassador_quota(bucket,window_start) values(p_bucket,h) on conflict do nothing;
 select calls into m from public.lex_ambassador_quota where bucket=p_bucket and window_start=h for update;
 if m>=6 then return false; end if;
 update public.lex_ambassador_quota set calls=calls+1 where (bucket='global' and window_start=d) or (bucket=p_bucket and window_start=h);
 delete from public.lex_ambassador_quota where window_start<now()-interval '2 days';
 return true;
end; $$;
revoke all on function public.lex_ambassador_reserve(text,integer) from public, anon, authenticated;
grant execute on function public.lex_ambassador_reserve(text,integer) to service_role;