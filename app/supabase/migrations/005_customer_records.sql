-- Run after 004. Customer credit limits, loyalty, and per-customer / per-product records.
alter table customers add column if not exists credit_limit numeric(14,2) not null default 0 check (credit_limit >= 0);
alter table business_settings add column if not exists loyalty_earn_per numeric(14,2) not null default 10 check (loyalty_earn_per >= 1),
                              add column if not exists loyalty_point_value numeric(14,4) not null default 0.10 check (loyalty_point_value >= 0);
alter table products add column if not exists unit text not null default 'pcs';

-- Credit limit is enforced by the database itself, whatever the client does.
create or replace function enforce_credit_limit() returns trigger language plpgsql as $$
begin
  if new.balance > old.balance and new.balance > new.credit_limit then
    raise exception 'Credit limit exceeded: limit %, would owe %', new.credit_limit, new.balance;
  end if;
  return new;
end $$;
create trigger trg_credit_limit before update of balance on customers for each row execute function enforce_credit_limit();

-- Changing a credit limit needs the 'creditlimit' sales permission (see 004 has_perm)
create or replace function guard_credit_limit_change() returns trigger language plpgsql as $$
begin
  if new.credit_limit is distinct from old.credit_limit and auth.uid() is not null and not has_perm('creditlimit') then
    raise exception 'Not authorized to change credit limits';
  end if;
  return new;
end $$;
create trigger trg_guard_limit before update of credit_limit on customers for each row execute function guard_credit_limit_change();

-- Ledgers: every change to a customer's balance or points is written automatically.
create table customer_ledger (
  id bigint generated always as identity primary key, customer_id uuid not null references customers(id),
  entry_type text not null, amount numeric(14,2) not null,          -- + owes more, - paid / reversed
  balance_after numeric(14,2) not null, reference text, created_by uuid, created_at timestamptz not null default now());
create table loyalty_ledger (
  id bigint generated always as identity primary key, customer_id uuid not null references customers(id),
  entry_type text not null, points int not null, points_after int not null,
  reference text, note text, created_by uuid, created_at timestamptz not null default now());
create index on customer_ledger(customer_id, created_at desc);
create index on loyalty_ledger(customer_id, created_at desc);

create or replace function write_customer_ledgers() returns trigger language plpgsql security definer set search_path = public as $$
declare ref text := nullif(current_setting('app.ref', true), '');   -- functions set this to the receipt number
begin
  if new.balance <> old.balance then
    insert into customer_ledger(customer_id, entry_type, amount, balance_after, reference, created_by)
    values (new.id, case when new.balance > old.balance then 'Credit sale' else 'Payment / reversal' end, new.balance - old.balance, new.balance, ref, auth.uid());
  end if;
  if new.loyalty_points <> old.loyalty_points then
    insert into loyalty_ledger(customer_id, entry_type, points, points_after, reference, created_by)
    values (new.id, case when new.loyalty_points > old.loyalty_points then 'Earned / restored' else 'Redeemed / reversed' end,
            new.loyalty_points - old.loyalty_points, new.loyalty_points, ref, auth.uid());
  end if;
  return new;
end $$;
create trigger trg_customer_ledgers after update of balance, loyalty_points on customers for each row execute function write_customer_ledgers();

-- Receive a payment against a customer's balance
create or replace function receive_payment(p_customer uuid, p_amount numeric, p_method payment_method) returns numeric
language plpgsql security definer set search_path = public as $$
declare v_bal numeric;
begin
  if not has_role('super_admin','manager','cashier','accountant') then raise exception 'Not authorized'; end if;
  select balance into v_bal from customers where id = p_customer for update;
  if p_amount <= 0 or p_amount > v_bal then raise exception 'Amount must be between 0 and the balance owed (%)', v_bal; end if;
  update customers set balance = balance - p_amount where id = p_customer returning balance into v_bal;
  perform write_audit('PAYMENT','customers', p_customer::text, jsonb_build_object('amount', p_amount, 'method', p_method));
  return v_bal;
end $$;

alter table customer_ledger enable row level security; alter table loyalty_ledger enable row level security;
create policy cl_read on customer_ledger for select using (has_role('super_admin','manager','cashier','accountant'));
create policy ll_read on loyalty_ledger for select using (has_role('super_admin','manager','cashier','accountant'));

-- Individual customer record: everything they bought
create view customer_purchases with (security_invoker = true) as
select s.customer_id, s.id as sale_id, s.receipt_no, s.created_at, s.status, si.product_id, si.product_name, si.qty, si.unit_price, si.line_total
from sales s join sale_items si on si.sale_id = s.id where s.customer_id is not null;
-- Individual product record: stock_movements (product_id, created_at desc) + this view for who bought it
create view product_sales with (security_invoker = true) as
select si.product_id, s.receipt_no, s.created_at, s.status, s.customer_id, si.qty, si.unit_price from sale_items si join sales s on s.id = si.sale_id;
-- NOTE: complete_sale() is extended in Stage 3 to read loyalty settings, redeem points, split credit,
-- and call set_config('app.ref', receipt_no, true) so ledgers carry the receipt number.
