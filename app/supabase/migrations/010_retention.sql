-- Run after 009. Long-term retention (designed for 10+ years): business records are archived, never deleted.
alter table business_settings add column if not exists retention_years int not null default 10 check (retention_years >= 1);

create or replace function forbid_delete() returns trigger language plpgsql as $$
begin raise exception 'Records are kept permanently: % cannot be deleted. Archive it instead.', tg_table_name; end $$;
create or replace function forbid_update() returns trigger language plpgsql as $$
begin raise exception 'Records in % are permanent and cannot be changed.', tg_table_name; end $$;

-- No deletes on any business record, for any user or role
do $$ declare t text; begin
  foreach t in array array['sales','sale_items','sale_payments','stock_movements','audit_logs','purchases','purchase_items',
                           'supplier_payments','customer_ledger','loyalty_ledger','customers','products','suppliers','expenses','categories']
  loop execute format('create trigger trg_keep_%1$s before delete on %1$I for each row execute function forbid_delete()', t); end loop; end $$;

-- Ledgers and the audit trail can also never be edited (corrections are new entries)
do $$ declare t text; begin
  foreach t in array array['audit_logs','stock_movements','customer_ledger','loyalty_ledger']
  loop execute format('create trigger trg_fixed_%1$s before update on %1$I for each row execute function forbid_update()', t); end loop; end $$;

-- Expenses are archived instead of deleted
alter table expenses add column if not exists archived_at timestamptz, add column if not exists archived_by uuid references profiles(id), add column if not exists archive_reason text;
create or replace function archive_expense(p_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not has_role('super_admin','manager','accountant') then raise exception 'Not authorized'; end if;
  if coalesce(trim(p_reason),'') = '' then raise exception 'A reason is required'; end if;
  update expenses set archived_at = now(), archived_by = auth.uid(), archive_reason = p_reason where id = p_id and archived_at is null;
  if not found then raise exception 'Expense not found or already archived'; end if;
  perform write_audit('EXPENSE_ARCHIVED','expenses', p_id::text, jsonb_build_object('reason', p_reason));
end $$;
create view expenses_active with (security_invoker = true) as select * from expenses where archived_at is null;

-- Indexes so reports stay fast when there are years of data
create index if not exists idx_sales_customer on sales(customer_id, created_at desc);
create index if not exists idx_sale_items_product on sale_items(product_id);
create index if not exists idx_moves_time on stock_movements(created_at desc);
create index if not exists idx_expenses_date on expenses(expense_date desc);
create index if not exists idx_audit_user on audit_logs(user_id, created_at desc);
