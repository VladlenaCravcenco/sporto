-- No browser roles can read attribution or confirm a sale.
create table if not exists public.sporto_purchase_tracking (
  order_id uuid primary key references public.order_requests(id) on delete cascade,
  visitor_hash text not null,
  source_path text not null,
  ga_client text,
  meta_user jsonb,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  payload jsonb,
  ga_sent boolean not null default false,
  meta_sent boolean not null default false,
  delivered_at timestamptz,
  sending_until timestamptz
);
alter table public.sporto_purchase_tracking enable row level security;
revoke all on public.sporto_purchase_tracking from public, anon, authenticated;
grant select, insert, update, delete on public.sporto_purchase_tracking to service_role;
create index if not exists sporto_tracking_visitor_idx on public.sporto_purchase_tracking(visitor_hash);
notify pgrst, 'reload schema';

-- Expire attribution on new orders without requiring the pg_cron extension.
create index if not exists sporto_tracking_created_idx on public.sporto_purchase_tracking(created_at);
create or replace function public.expire_sporto_attribution() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.sporto_purchase_tracking where created_at < now() - interval '30 days';
  return null;
end;
$$;
drop trigger if exists expire_sporto_attribution on public.sporto_purchase_tracking;
create trigger expire_sporto_attribution after insert on public.sporto_purchase_tracking
for each statement execute function public.expire_sporto_attribution();
