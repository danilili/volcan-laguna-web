-- 012_web_telemetria: who hits the booking pages and who spends the Beds24
-- credit pool (100 credits / 5 min, shared by the site, n8n and Tlali).
-- Written by the site with the service role (proxy.ts, lib/telemetria.ts);
-- read by n8n "VL · alerta-beds24". Idempotent.

create table if not exists web_trafico (
  id bigint generated always as identity primary key,
  ts timestamptz not null default now(),
  ruta text not null,
  casa text,
  arrival text,
  departure text,
  personas text,
  mes text,
  ip text,
  pais text,
  region text,
  ciudad text,
  asn text,
  ja4 text,
  ua text,
  es_bot boolean,
  referer text,
  idioma text,
  prefetch boolean,
  rsc boolean,
  sec_fetch_site text,
  sec_fetch_mode text,
  bloqueado boolean not null default false
);
create index if not exists web_trafico_ts_idx on web_trafico (ts desc);
create index if not exists web_trafico_ip_ts_idx on web_trafico (ip, ts desc);

create table if not exists beds24_uso (
  id bigint generated always as identity primary key,
  ts timestamptz not null default now(),
  origen text not null default 'web',
  endpoint text not null,
  status integer,
  costo numeric,
  restantes integer
);
create index if not exists beds24_uso_ts_idx on beds24_uso (ts desc);

alter table web_trafico enable row level security;
alter table beds24_uso enable row level security;
grant select, insert on web_trafico, beds24_uso to service_role;

-- Last hour of booking-page traffic, grouped by who it is.
create or replace view v_web_trafico_origen with (security_invoker = true) as
select ip, pais, asn, ja4, left(ua, 120) as ua, es_bot,
       count(*) as visitas,
       count(*) filter (where arrival is not null) as con_fechas,
       count(distinct coalesce(casa, '') || '|' || coalesce(arrival, '') || '|' || coalesce(departure, '') || '|' || coalesce(mes, '')) as busquedas_distintas,
       min(ts) as primera, max(ts) as ultima
from web_trafico
where ts > now() - interval '1 hour'
group by ip, pais, asn, ja4, left(ua, 120), es_bot
order by visitas desc;

-- Beds24 credit pool as the site saw it, in 5-minute buckets (last 24 h).
create or replace view v_beds24_uso_5min with (security_invoker = true) as
select to_timestamp(floor(extract(epoch from ts) / 300) * 300) as ventana,
       origen,
       count(*) as llamadas,
       coalesce(sum(costo), 0) as creditos,
       min(restantes) as restantes_min,
       count(*) filter (where status = 429) as rechazos_429
from beds24_uso
where ts > now() - interval '24 hours'
group by 1, 2
order by 1 desc;

notify pgrst, 'reload schema';
