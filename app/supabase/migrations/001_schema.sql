-- =====================================================================
-- HLB PLUX ENTERPRISE POS  |  Stage 1: Schema, RLS, core functions
-- Run in Supabase SQL Editor (or `supabase db push`).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- ENUMS ----------------------------------------------------
create type app_role as enum ('super_admin','manager','cashier','inventory_officer','accountant');
create type payment_method as enum ('cash','mobile_money','card','credit');
create type sale_status as enum ('completed','refunded','partially_refunded','cancelled');
create type stock_move_type as enum ('purchase','sale','refund','adjustment','opening','import','damage','return_to_supplier');
create type import_status as enum ('previewed','processing','completed','failed');

-- ---------- HELPERS --------------------------------------------------
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------- PROFILES / ROLES ----------------------------------------
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null check (length(trim(full_name)) >= 2),
  phone       text,
  role        app_role not null default 'cashier',
  permissions jsonb not null default '{}'::jsonb,   -- per-user overrides
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger trg_profiles_upd before update on profiles for each row execute function set_updated_at();

-- Role lookup used by every RLS policy. Disabled users get NULL = no access.
create or replace function auth_role() returns app_role
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid() and is_active
$$;

create or replace function has_role(variadic roles app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(auth_role() = any(roles), false)
$$;

-- New auth users get a profile. First user ever becomes super_admin.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id, full_name, role)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)),
          case when (select count(*) from profiles) = 0 then 'super_admin'::app_role else 'cashier'::app_role end);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- ---------- BUSINESS SETTINGS (single row) --------------------------
create table business_settings (
  id              int primary key default 1 check (id = 1),
  business_name   text not null default 'HLB PLUX ENTERPRISE',
  tagline         text default 'Electricals, Electronics & More — Quality Yet Affordable',
  logo_url        text,
  address         text,
  phone           text,
  email           text,
  currency_code   text not null default 'GHS',
  currency_symbol text not null default 'GH₵',
  tax_name        text not null default 'VAT',
  tax_rate        numeric(5,2) not null default 0 check (tax_rate between 0 and 100),
  tax_inclusive   boolean not null default true,   -- prices already include tax?
  receipt_footer  text default 'Thank you for shopping with us!',
  receipt_width   text not null default '80mm' check (receipt_width in ('58mm','80mm','A4')),
  low_stock_default numeric(14,3) not null default 5,
  updated_at      timestamptz not null default now()
);
insert into business_settings(id) values (1);
create trigger trg_settings_upd before update on business_settings for each row execute function set_updated_at();

-- ---------- CATALOGUE -----------------------------------------------
create table categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table products (
  id             uuid primary key default gen_random_uuid(),
  sku            text not null unique,
  barcode        text unique,
  name           text not null check (length(trim(name)) > 0),
  category_id    uuid references categories(id) on delete set null,
  unit           text not null default 'pcs',
  cost_price     numeric(14,2) not null default 0 check (cost_price >= 0),
  selling_price  numeric(14,2) not null default 0 check (selling_price >= 0),
  stock_qty      numeric(14,3) not null default 0,
  reorder_level  numeric(14,3) not null default 5 check (reorder_level >= 0),
  track_stock    boolean not null default true,
  is_taxable     boolean not null default true,
  expiry_date    date,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index idx_products_name on products using gin (to_tsvector('simple', name));
create index idx_products_cat on products(category_id);
create trigger trg_products_upd before update on products for each row execute function set_updated_at();

create table stock_movements (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references products(id),
  move_type   stock_move_type not null,
  qty_change  numeric(14,3) not null,           -- + in, - out
  qty_after   numeric(14,3) not null,
  unit_cost   numeric(14,2),
  reference   text,                              -- receipt no, PO no, batch id
  reason      text,
  created_by  uuid references profiles(id),
  created_at  timestamptz not null default now()
);
create index idx_moves_product on stock_movements(product_id, created_at desc);

-- ---------- PARTIES --------------------------------------------------
create table customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text, email text, address text,
  loyalty_points int not null default 0 check (loyalty_points >= 0),
  balance numeric(14,2) not null default 0,      -- amount customer owes us
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index uq_customer_phone on customers(phone) where phone is not null;
create trigger trg_customers_upd before update on customers for each row execute function set_updated_at();

create table suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_person text, phone text, email text, address text,
  balance numeric(14,2) not null default 0,      -- amount we owe supplier
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_suppliers_upd before update on suppliers for each row execute function set_updated_at();

create table purchases (
  id uuid primary key default gen_random_uuid(),
  purchase_no text not null unique,
  supplier_id uuid not null references suppliers(id),
  total numeric(14,2) not null check (total >= 0),
  amount_paid numeric(14,2) not null default 0 check (amount_paid >= 0),
  purchase_date date not null default current_date,
  notes text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);
create table purchase_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references purchases(id) on delete cascade,
  product_id uuid not null references products(id),
  qty numeric(14,3) not null check (qty > 0),
  unit_cost numeric(14,2) not null check (unit_cost >= 0),
  line_total numeric(14,2) not null
);
create table supplier_payments (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references suppliers(id),
  purchase_id uuid references purchases(id),
  amount numeric(14,2) not null check (amount > 0),
  method payment_method not null,
  paid_on date not null default current_date,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

-- ---------- SALES ----------------------------------------------------
create sequence receipt_seq start 1;

create table sales (
  id uuid primary key default gen_random_uuid(),
  receipt_no text not null unique,
  customer_id uuid references customers(id),
  cashier_id uuid not null references profiles(id),
  subtotal numeric(14,2) not null,               -- before discount & tax
  discount_total numeric(14,2) not null default 0 check (discount_total >= 0),
  tax_total numeric(14,2) not null default 0,
  total numeric(14,2) not null check (total >= 0),
  amount_paid numeric(14,2) not null default 0,
  change_given numeric(14,2) not null default 0,
  cost_total numeric(14,2) not null default 0,   -- COGS snapshot for profit
  status sale_status not null default 'completed',
  notes text,
  created_at timestamptz not null default now()
);
create index idx_sales_date on sales(created_at desc);
create index idx_sales_cashier on sales(cashier_id, created_at desc);

create table sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references sales(id) on delete cascade,
  product_id uuid not null references products(id),
  product_name text not null,                    -- snapshot
  qty numeric(14,3) not null check (qty > 0),
  unit_price numeric(14,2) not null,
  unit_cost numeric(14,2) not null,
  discount numeric(14,2) not null default 0,
  tax numeric(14,2) not null default 0,
  line_total numeric(14,2) not null
);
create index idx_sale_items_sale on sale_items(sale_id);

create table sale_payments (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references sales(id) on delete cascade,
  method payment_method not null,
  amount numeric(14,2) not null check (amount > 0),
  reference text                                  -- MoMo txn id / card last4
);

create table held_sales (
  id uuid primary key default gen_random_uuid(),
  cashier_id uuid not null references profiles(id),
  label text,
  cart jsonb not null,
  created_at timestamptz not null default now()
);

-- ---------- EXPENSES -------------------------------------------------
create table expense_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);
create table expenses (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references expense_categories(id),
  description text not null,
  amount numeric(14,2) not null check (amount > 0),
  method payment_method not null default 'cash',
  expense_date date not null default current_date,
  employee_id uuid references profiles(id),
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

-- ---------- IMPORTS & AUDIT -----------------------------------------
create table import_batches (
  id uuid primary key default gen_random_uuid(),
  entity text not null,                           -- products | customers | suppliers ...
  file_name text not null,
  status import_status not null default 'previewed',
  total_rows int default 0, imported_rows int default 0,
  skipped_rows int default 0, error_rows int default 0,
  allow_overwrite boolean not null default false, -- explicit authorization flag
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);
create table import_errors (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references import_batches(id) on delete cascade,
  row_number int, message text not null, row_data jsonb
);

create table audit_logs (
  id bigint generated always as identity primary key,
  user_id uuid,
  action text not null,                           -- LOGIN_FAILED, SALE, REFUND, INSERT, UPDATE ...
  entity text,
  entity_id text,
  details jsonb,
  created_at timestamptz not null default now()
);
create index idx_audit_time on audit_logs(created_at desc);

create or replace function write_audit(p_action text, p_entity text, p_id text, p_details jsonb)
returns void language sql security definer set search_path = public as $$
  insert into audit_logs(user_id, action, entity, entity_id, details)
  values (auth.uid(), p_action, p_entity, p_id, p_details)
$$;

-- Generic row-change audit trigger (products, users, customers, suppliers, settings, expenses)
create or replace function audit_row_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare rid text;
begin
  rid := coalesce((to_jsonb(coalesce(new, old))->>'id'), '1');
  insert into audit_logs(user_id, action, entity, entity_id, details)
  values (auth.uid(), tg_op, tg_table_name, rid,
          jsonb_build_object('old', case when tg_op <> 'INSERT' then to_jsonb(old) end,
                             'new', case when tg_op <> 'DELETE' then to_jsonb(new) end));
  return coalesce(new, old);
end $$;

create trigger aud_products   after insert or update or delete on products   for each row execute function audit_row_change();
create trigger aud_profiles   after insert or update or delete on profiles   for each row execute function audit_row_change();
create trigger aud_customers  after insert or update or delete on customers  for each row execute function audit_row_change();
create trigger aud_suppliers  after insert or update or delete on suppliers  for each row execute function audit_row_change();
create trigger aud_expenses   after insert or update or delete on expenses   for each row execute function audit_row_change();
create trigger aud_settings   after update on business_settings              for each row execute function audit_row_change();

-- ---------- ATOMIC SALE ---------------------------------------------
-- p_items:    [{"product_id": "...", "qty": 2, "discount": 0}]
-- p_payments: [{"method":"cash","amount":50,"reference":null}, ...]
-- Prices, costs and tax are read from the database, never trusted from the client.
create or replace function complete_sale(
  p_customer_id uuid, p_items jsonb, p_payments jsonb,
  p_order_discount numeric default 0, p_notes text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s business_settings; it jsonb; pay jsonb; prod products;
  v_sale_id uuid := gen_random_uuid(); v_receipt text;
  v_qty numeric; v_disc numeric; v_gross numeric; v_net numeric; v_tax numeric;
  v_subtotal numeric := 0; v_disc_total numeric := 0; v_tax_total numeric := 0;
  v_cost numeric := 0; v_total numeric; v_paid numeric := 0; v_cash numeric := 0;
  v_credit numeric := 0; v_change numeric := 0; v_after numeric;
begin
  if not has_role('super_admin','manager','cashier') then
    raise exception 'Not authorized to make sales';
  end if;
  if jsonb_array_length(coalesce(p_items,'[]')) = 0 then raise exception 'Cart is empty'; end if;
  if coalesce(p_order_discount,0) < 0 then raise exception 'Invalid discount'; end if;

  select * into s from business_settings where id = 1;
  v_receipt := 'HLB-' || lpad(nextval('receipt_seq')::text, 6, '0');  -- short, searchable e.g. HLB-000232

  insert into sales(id, receipt_no, customer_id, cashier_id, subtotal, total, notes)
  values (v_sale_id, v_receipt, p_customer_id, auth.uid(), 0, 0, p_notes);

  for it in select * from jsonb_array_elements(p_items) loop
    v_qty  := (it->>'qty')::numeric;
    v_disc := coalesce((it->>'discount')::numeric, 0);
    if v_qty <= 0 then raise exception 'Quantity must be positive'; end if;

    select * into prod from products where id = (it->>'product_id')::uuid and is_active for update;
    if not found then raise exception 'Product not found or inactive'; end if;
    if prod.track_stock and prod.stock_qty < v_qty then
      raise exception 'Insufficient stock for % (available %)', prod.name, prod.stock_qty;
    end if;

    v_gross := round(v_qty * prod.selling_price, 2);
    if v_disc < 0 or v_disc > v_gross then raise exception 'Invalid discount on %', prod.name; end if;
    v_net := v_gross - v_disc;

    if prod.is_taxable and s.tax_rate > 0 then
      if s.tax_inclusive then v_tax := round(v_net - v_net / (1 + s.tax_rate/100), 2);
      else v_tax := round(v_net * s.tax_rate/100, 2); end if;
    else v_tax := 0; end if;

    insert into sale_items(sale_id, product_id, product_name, qty, unit_price, unit_cost, discount, tax, line_total)
    values (v_sale_id, prod.id, prod.name, v_qty, prod.selling_price, prod.cost_price, v_disc, v_tax,
            case when s.tax_inclusive then v_net else v_net + v_tax end);

    if prod.track_stock then
      v_after := prod.stock_qty - v_qty;
      update products set stock_qty = v_after where id = prod.id;
      insert into stock_movements(product_id, move_type, qty_change, qty_after, unit_cost, reference, created_by)
      values (prod.id, 'sale', -v_qty, v_after, prod.cost_price, v_receipt, auth.uid());
    end if;

    v_subtotal   := v_subtotal + v_gross;
    v_disc_total := v_disc_total + v_disc;
    v_tax_total  := v_tax_total + v_tax;
    v_cost       := v_cost + round(v_qty * prod.cost_price, 2);
  end loop;

  -- order-level discount (applied after items; tax shown is on item-level amounts)
  v_disc_total := v_disc_total + p_order_discount;
  v_total := v_subtotal - v_disc_total + case when s.tax_inclusive then 0 else v_tax_total end;
  if v_total < 0 then raise exception 'Discount exceeds sale total'; end if;

  for pay in select * from jsonb_array_elements(p_payments) loop
    if (pay->>'amount')::numeric <= 0 then raise exception 'Invalid payment amount'; end if;
    v_paid := v_paid + (pay->>'amount')::numeric;
    if pay->>'method' = 'cash'   then v_cash   := v_cash   + (pay->>'amount')::numeric; end if;
    if pay->>'method' = 'credit' then v_credit := v_credit + (pay->>'amount')::numeric; end if;
  end loop;

  if v_credit > 0 and p_customer_id is null then
    raise exception 'A customer must be selected for credit sales';
  end if;
  if v_paid < v_total then raise exception 'Payment (%) is less than total (%)', v_paid, v_total; end if;
  v_change := v_paid - v_total;
  if v_change > v_cash then raise exception 'Overpayment can only be returned from cash'; end if;

  -- record payments (cash net of change)
  for pay in select * from jsonb_array_elements(p_payments) loop
    insert into sale_payments(sale_id, method, amount, reference)
    values (v_sale_id, (pay->>'method')::payment_method,
            case when pay->>'method'='cash' then (pay->>'amount')::numeric - least(v_change, (pay->>'amount')::numeric) else (pay->>'amount')::numeric end,
            pay->>'reference');
    if pay->>'method'='cash' then v_change := v_change - least(v_change,(pay->>'amount')::numeric); end if;
  end loop;
  v_change := v_paid - v_total;

  update sales set subtotal = v_subtotal, discount_total = v_disc_total, tax_total = v_tax_total,
         total = v_total, amount_paid = v_paid, change_given = v_change, cost_total = v_cost
   where id = v_sale_id;

  if p_customer_id is not null then
    update customers set balance = balance + v_credit,
           loyalty_points = loyalty_points + floor(v_total / 10)::int   -- 1 point per 10 currency units
     where id = p_customer_id;
  end if;

  perform write_audit('SALE','sales', v_sale_id::text,
          jsonb_build_object('receipt', v_receipt, 'total', v_total));
  return jsonb_build_object('sale_id', v_sale_id, 'receipt_no', v_receipt, 'total', v_total, 'change', v_change);
end $$;

-- ---------- STOCK ADJUSTMENT (inventory officer / manager) ----------
create or replace function adjust_stock(p_product uuid, p_qty_change numeric, p_type stock_move_type, p_reason text)
returns numeric language plpgsql security definer set search_path = public as $$
declare v_new numeric;
begin
  if not has_role('super_admin','manager','inventory_officer') then raise exception 'Not authorized'; end if;
  if p_type not in ('adjustment','damage','opening','purchase','return_to_supplier') then raise exception 'Invalid movement type'; end if;
  if coalesce(trim(p_reason),'') = '' then raise exception 'A reason is required'; end if;
  update products set stock_qty = stock_qty + p_qty_change where id = p_product returning stock_qty into v_new;
  if v_new is null then raise exception 'Product not found'; end if;
  if v_new < 0 then raise exception 'Stock cannot go negative'; end if;
  insert into stock_movements(product_id, move_type, qty_change, qty_after, reason, created_by)
  values (p_product, p_type, p_qty_change, v_new, p_reason, auth.uid());
  perform write_audit('STOCK_ADJUST','products', p_product::text,
          jsonb_build_object('change', p_qty_change, 'reason', p_reason));
  return v_new;
end $$;

-- Failed/successful login logging (called from the client after auth attempt)
create or replace function log_login(p_email text, p_success boolean)
returns void language sql security definer set search_path = public as $$
  insert into audit_logs(user_id, action, entity, details)
  values (auth.uid(), case when p_success then 'LOGIN' else 'LOGIN_FAILED' end, 'auth',
          jsonb_build_object('email', p_email))
$$;
grant execute on function log_login(text, boolean) to anon, authenticated;

-- ---------- ROW LEVEL SECURITY --------------------------------------
do $$ declare t text; begin
  foreach t in array array['profiles','business_settings','categories','products','stock_movements',
    'customers','suppliers','purchases','purchase_items','supplier_payments','sales','sale_items',
    'sale_payments','held_sales','expense_categories','expenses','import_batches','import_errors','audit_logs']
  loop execute format('alter table %I enable row level security', t); end loop; end $$;

-- profiles: everyone active reads own; admins manage all
create policy prof_self_read  on profiles for select using (id = auth.uid() or has_role('super_admin','manager'));
create policy prof_admin_all  on profiles for all    using (has_role('super_admin')) with check (has_role('super_admin'));

-- settings: all staff read, admin writes
create policy set_read  on business_settings for select using (auth_role() is not null);
create policy set_write on business_settings for update using (has_role('super_admin')) with check (has_role('super_admin'));

-- catalogue: all staff read; inventory/managers write
create policy cat_read  on categories for select using (auth_role() is not null);
create policy cat_write on categories for all using (has_role('super_admin','manager','inventory_officer')) with check (has_role('super_admin','manager','inventory_officer'));
create policy prod_read  on products for select using (auth_role() is not null);
create policy prod_write on products for all using (has_role('super_admin','manager','inventory_officer')) with check (has_role('super_admin','manager','inventory_officer'));
create policy mov_read on stock_movements for select using (has_role('super_admin','manager','inventory_officer','accountant'));
-- stock_movements has NO insert policy: only SECURITY DEFINER functions write it.

-- customers: cashiers can read/create; managers edit
create policy cust_read  on customers for select using (auth_role() is not null);
create policy cust_ins   on customers for insert with check (has_role('super_admin','manager','cashier'));
create policy cust_upd   on customers for update using (has_role('super_admin','manager')) with check (has_role('super_admin','manager'));

-- suppliers & purchases
create policy sup_read  on suppliers for select using (has_role('super_admin','manager','inventory_officer','accountant'));
create policy sup_write on suppliers for all using (has_role('super_admin','manager','inventory_officer')) with check (has_role('super_admin','manager','inventory_officer'));
create policy pur_read  on purchases for select using (has_role('super_admin','manager','inventory_officer','accountant'));
create policy pur_write on purchases for all using (has_role('super_admin','manager','inventory_officer')) with check (has_role('super_admin','manager','inventory_officer'));
create policy puri_read  on purchase_items for select using (has_role('super_admin','manager','inventory_officer','accountant'));
create policy puri_write on purchase_items for all using (has_role('super_admin','manager','inventory_officer')) with check (has_role('super_admin','manager','inventory_officer'));
create policy sp_read  on supplier_payments for select using (has_role('super_admin','manager','accountant'));
create policy sp_write on supplier_payments for all using (has_role('super_admin','manager','accountant')) with check (has_role('super_admin','manager','accountant'));

-- sales: cashiers see only their own; management/accounting see all. Writes only via complete_sale().
create policy sales_read on sales for select using (
  has_role('super_admin','manager','accountant') or (has_role('cashier') and cashier_id = auth.uid()));
create policy si_read on sale_items for select using (exists (select 1 from sales s where s.id = sale_id));
create policy sp2_read on sale_payments for select using (exists (select 1 from sales s where s.id = sale_id));

create policy held_own on held_sales for all using (cashier_id = auth.uid()) with check (cashier_id = auth.uid());

-- expenses
create policy expc_read  on expense_categories for select using (auth_role() is not null);
create policy expc_write on expense_categories for all using (has_role('super_admin','manager','accountant')) with check (has_role('super_admin','manager','accountant'));
create policy exp_read  on expenses for select using (has_role('super_admin','manager','accountant'));
create policy exp_write on expenses for all using (has_role('super_admin','manager','accountant')) with check (has_role('super_admin','manager','accountant'));

-- imports & audit
create policy imp_all on import_batches for all using (has_role('super_admin','manager','inventory_officer')) with check (has_role('super_admin','manager','inventory_officer'));
create policy impe_all on import_errors for all using (has_role('super_admin','manager','inventory_officer')) with check (has_role('super_admin','manager','inventory_officer'));
create policy audit_read on audit_logs for select using (has_role('super_admin','manager'));
-- audit_logs: no insert/update/delete policies = tamper-proof from the client.

-- ---------- SEED DATA -----------------------------------------------
insert into categories(name) values ('Electricals'),('Electronics'),('Lighting'),('Cables & Wiring'),('Accessories'),('General');
insert into expense_categories(name) values ('Rent'),('Utilities'),('Salaries'),('Transport'),('Supplies'),('Marketing'),('Maintenance'),('Other');
