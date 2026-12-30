-- Jalankan di proyek Supabase khusus Era Cellular.
begin;
do $$
declare t text;
begin
  foreach t in array array['users','sessions','employee_reports','reviews','products','branches','job_openings','job_applications'] loop
    execute format('create table if not exists public.%I (k text primary key, v jsonb not null check (jsonb_typeof(v) = ''object'' and v->>''id'' = k))', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant select, insert, update, delete on public.%I to service_role',t);
  end loop;
end $$;

create unique index if not exists staff_email on public.users (lower(v->>'email'));
create index if not exists application_lookup on public.job_applications ((v->>'application'),(v->>'email'));
create unique index if not exists vacancy_slug on public.job_openings ((v->>'slug'));
create table if not exists public.era_limits (k text primary key, hits integer not null, created timestamptz default now());
alter table public.era_limits enable row level security;
revoke all on public.era_limits from public, anon, authenticated;
grant select,insert,update,delete on public.era_limits to service_role;
create or replace function public.era_hit(bucket text) returns integer
language sql security invoker set search_path = '' as $$
insert into public.era_limits(k,hits) values(bucket,1)
on conflict(k) do update set hits=public.era_limits.hits+1 returning hits;
$$;
revoke all on function public.era_hit(text) from public,anon,authenticated;
grant execute on function public.era_hit(text) to service_role;

insert into storage.buckets(id,name,public,file_size_limit)
values ('applications','applications',false,5242880)
on conflict(id) do update set public=false,file_size_limit=5242880;
commit;

-- Sesudah membuat akun di Authentication, sesuaikan email dan jalankan dua baris ini.
-- insert into public.users(k,v)
-- select id::text,jsonb_build_object('id',id::text,'name','Owner','email',email,'role','Owner') from auth.users where email='EMAIL_OWNER';

-- Snapshot mingguan untuk pemulihan data bisnis, rotasi empat minggu.
create extension if not exists pg_cron;
create schema if not exists era_archive;
revoke all on schema era_archive from public,anon,authenticated;
create table if not exists era_archive.backups(created timestamptz default now(),source text, data jsonb);
select cron.schedule('era-weekly','0 20 * * 0',$task$
do $body$
declare t text;
begin
foreach t in array array['users','employee_reports','reviews','products','branches','job_openings','job_applications'] loop
execute format('insert into era_archive.backups(source,data) select %L, jsonb_agg(v) from public.%I',t,t);
end loop;
delete from era_archive.backups where created < now()-interval '27 days';
delete from public.era_limits where created < now()-interval '2 days';
delete from public.sessions where (v->>'until')::bigint < extract(epoch from now())*1000;
end $body$;
$task$);
