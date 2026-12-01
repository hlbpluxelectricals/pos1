-- Run after 010. Editable payment methods, owner protection, security settings, large-action approvals.

-- 1) Permissions (stored in profiles.permissions -> sales): seevalue, seeprofit, editpay
--    has_perm('seevalue') / has_perm('seeprofit') decide who may read stock value, profit and losses.
--    Cost and profit data must only be exposed through these views (see 2) so the browser never receives it otherwise.
create or replace view products_public with (security_invoker = true) as
  select id, sku, barcode, name, category_id, unit, selling_price, stock_qty, reorder_level, expiry_date, is_active from products;
create or replace view products_costed with (security_invoker = true) as
  select p.*, case when has_perm('cost') then p.cost_price end as visible_cost_price from products p;
create or replace function stock_value() returns table(units numeric, value_at_cost numeric, value_at_retail numeric)
language sql stable security definer set search_path = public as $$
  select case when has_perm('seevalue') then coalesce(sum(stock_qty),0) end,
         case when has_perm('seevalue') and has_perm('cost') then coalesce(sum(stock_qty*cost_price),0) end,
         case when has_perm('seevalue') then coalesce(sum(stock_qty*selling_price),0) end
  from products where is_active and track_stock
$$;
create or replace function profit_summary(p_from date, p_to date) returns table(sales numeric, gross_profit numeric, expenses numeric, net_profit numeric)
language plpgsql stable security definer set search_path = public as $$
declare v_s numeric; v_gp numeric; v_e numeric;
begin
  if not has_perm('seeprofit') then raise exception 'Not authorized to view profit and losses'; end if;
  select coalesce(sum(total),0), coalesce(sum(total - tax_total - cost_total),0) into v_s, v_gp from sales where status = 'completed' and created_at::date between p_from and p_to;
  select coalesce(sum(amount),0) into v_e from expenses where archived_at is null and expense_date between p_from and p_to;
  return query select v_s, v_gp, v_e, v_gp - v_e;
end $$;
-- Revoke direct reads of cost data from staff roles that must not see it (apply after the POS reads prices from products_public)
-- revoke select (cost_price) on products from authenticated;   -- then grant per role via the functions above

-- 2) Editable payment methods (replaces the fixed list; past payments keep their method names)
create table payment_methods (
  name text primary key check (name ~ '^[A-Za-z0-9][A-Za-z0-9 &/-]{1,19}$' and lower(name) <> 'split'),
  kind text not null check (kind in ('cash','mobile','card','bank','credit')),
  requires_reference boolean not null default false,
  active boolean not null default true,
  sort int not null default 0, created_at timestamptz not null default now());
insert into payment_methods(name, kind, requires_reference, sort) values ('Cash','cash',false,1),('MoMo','mobile',true,2),('Card','card',false,3),('Credit','credit',false,4);
alter table payment_methods enable row level security;
create policy pm_read  on payment_methods for select using (auth_role() is not null);
create policy pm_write on payment_methods for all using (has_role('super_admin')) with check (has_role('super_admin'));
create trigger aud_pm after insert or update on payment_methods for each row execute function audit_row_change();
create trigger trg_keep_pm before delete on payment_methods for each row execute function forbid_delete();
alter table business_settings add column if not exists allow_split boolean not null default true;
-- sale_payments / expenses / supplier_payments store the method NAME as text from Stage 3 on:
alter table sale_payments add column if not exists method_name text references payment_methods(name) on update cascade;
alter table sale_payments add column if not exists reference_no text;
update sale_payments set method_name = case method::text when 'mobile_money' then 'MoMo' when 'cash' then 'Cash' when 'card' then 'Card' else 'Credit' end where method_name is null;

-- 3) Owner protection
alter table profiles add column if not exists is_owner boolean not null default false;
create unique index if not exists uq_one_owner on profiles(is_owner) where is_owner;
update profiles set is_owner = true where id = (select id from profiles where role = 'super_admin' order by created_at limit 1) and not exists (select 1 from profiles where is_owner);
create or replace function guard_owner() returns trigger language plpgsql as $$
begin
  if old.is_owner and (tg_op = 'DELETE' or new.role <> 'super_admin' or not new.is_active or new.is_owner is distinct from old.is_owner)
     and coalesce(auth.uid(), old.id) <> old.id then raise exception 'The owner account cannot be changed by anyone else'; end if;
  if old.is_owner and tg_op = 'DELETE' then raise exception 'The owner account cannot be deleted'; end if;
  if tg_op = 'UPDATE' and new.role = 'super_admin' and old.role <> 'super_admin' and not exists (select 1 from profiles where id = auth.uid() and is_owner) and auth.uid() is not null then
    raise exception 'Only the owner can create Super Administrators'; end if;
  return coalesce(new, old);
end $$;
create trigger trg_guard_owner before update or delete on profiles for each row execute function guard_owner();
create or replace function is_owner() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_owner from profiles where id = auth.uid() and is_active), false) $$;

-- 4) Security settings (owner only) and second-person approval for large refunds / deletes
alter table business_settings add column if not exists security jsonb not null default '{"idle":15,"maxFail":5,"lockSec":30,"minPw":8,"maxDisc":10,"approveAbove":500}'::jsonb;
create or replace function guard_security_settings() returns trigger language plpgsql as $$
begin
  if new.security is distinct from old.security and not is_owner() then raise exception 'Only the owner can change security settings'; end if;
  return new;
end $$;
create trigger trg_guard_security before update on business_settings for each row execute function guard_security_settings();
create table approvals (
  id uuid primary key default gen_random_uuid(), action text not null, entity_id text not null, amount numeric(14,2),
  requested_by uuid not null references profiles(id), approved_by uuid not null references profiles(id), created_at timestamptz not null default now(),
  check (requested_by <> approved_by));
alter table approvals enable row level security;
create policy appr_read on approvals for select using (has_role('super_admin','manager'));
-- delete_order / refund functions require an approvals row for amounts above business_settings.security->>'approveAbove'
-- unless the caller is the owner (wired in when refunds are built in Stage 3).
-- Restoring backups and clearing data are server-side owner-only operations (is_owner()).
