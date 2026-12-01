-- Run after 003. Premium POS permissions + order edit / delete.
-- Permissions live in profiles.permissions -> {"sales": {"discount":true,"delete":true,...}}
-- Keys: discount, price, hold, credit, reprint, viewall, edit, refund, delete, cost, drawer, shift, export, stockadj
-- Super Administrators always have every permission.
create or replace function has_perm(p_key text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'super_admin' or coalesce((permissions->'sales'->>p_key)::boolean, false)
                   from profiles where id = auth.uid() and is_active), false)
$$;

-- Cashiers see only their own sales unless they hold the 'viewall' permission
drop policy if exists sales_read on sales;
create policy sales_read on sales for select using (
  has_role('super_admin','manager','accountant') or has_perm('viewall') or (has_role('cashier') and cashier_id = auth.uid()));

alter table sales add column if not exists deleted_at timestamptz, add column if not exists deleted_by uuid references profiles(id), add column if not exists delete_reason text;

-- Change the cashier and/or customer on an existing order (needs 'edit')
create or replace function change_order_user(p_sale uuid, p_cashier uuid, p_customer uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare s sales;
begin
  if not has_perm('edit') then raise exception 'Not authorized to edit orders'; end if;
  if coalesce(trim(p_reason),'') = '' then raise exception 'A reason is required'; end if;
  select * into s from sales where id = p_sale for update;
  if not found then raise exception 'Order not found'; end if;
  if s.status <> 'completed' then raise exception 'Only completed orders can be changed'; end if;
  if not exists (select 1 from profiles where id = p_cashier and is_active and role in ('super_admin','manager','cashier')) then
    raise exception 'Choose an active cashier'; end if;
  update sales set cashier_id = p_cashier, customer_id = p_customer where id = p_sale;
  perform write_audit('ORDER_EDIT','sales', p_sale::text, jsonb_build_object('receipt', s.receipt_no,
    'old_cashier', s.cashier_id, 'new_cashier', p_cashier, 'old_customer', s.customer_id, 'new_customer', p_customer, 'reason', p_reason));
end $$;

-- Delete (void) an order: stock returns, credit reversed, row kept for the audit trail (needs 'delete')
create or replace function delete_order(p_sale uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare s sales; it record; v_new numeric; v_credit numeric;
begin
  if not has_perm('delete') then raise exception 'Not authorized to delete orders'; end if;
  if coalesce(trim(p_reason),'') = '' then raise exception 'A reason is required'; end if;
  select * into s from sales where id = p_sale for update;
  if not found then raise exception 'Order not found'; end if;
  if s.status = 'cancelled' then raise exception 'Order is already deleted'; end if;
  if s.status = 'completed' then  -- refunded orders already returned their stock
    for it in select si.product_id, si.qty from sale_items si join products p on p.id = si.product_id and p.track_stock where si.sale_id = p_sale loop
      update products set stock_qty = stock_qty + it.qty where id = it.product_id returning stock_qty into v_new;
      insert into stock_movements(product_id, move_type, qty_change, qty_after, reference, reason, created_by)
      values (it.product_id, 'refund', it.qty, v_new, s.receipt_no, 'Order deleted: ' || p_reason, auth.uid());
    end loop;
    if s.customer_id is not null then
      select coalesce(sum(amount),0) into v_credit from sale_payments where sale_id = p_sale and method = 'credit';
      update customers set balance = greatest(0, balance - v_credit),
             loyalty_points = greatest(0, loyalty_points - floor(s.total / 10)::int) where id = s.customer_id;
    end if;
  end if;
  update sales set status = 'cancelled', deleted_at = now(), deleted_by = auth.uid(), delete_reason = p_reason where id = p_sale;
  perform write_audit('ORDER_DELETED','sales', p_sale::text, jsonb_build_object('receipt', s.receipt_no, 'total', s.total, 'reason', p_reason));
end $$;
-- Dashboard / reports must filter: status = 'completed'
