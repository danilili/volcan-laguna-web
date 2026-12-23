-- 013_web_trafico_interno: marks visits from D4ny's and Bea's own browsers
-- (?interno=1, see lib/interno.ts) so they can be left out of the traffic
-- numbers. Rows from before this migration stay false. Idempotent.

alter table web_trafico add column if not exists interno boolean not null default false;

comment on column web_trafico.interno is 'Visit from a browser marked with ?interno=1 (D4ny, Bea).';

notify pgrst, 'reload schema';
