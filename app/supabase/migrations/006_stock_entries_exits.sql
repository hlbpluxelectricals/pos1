-- Run after 005. Product columns + a full record of every stock entry and exit.
alter table products add column if not exists supplier_id uuid references suppliers(id) on delete set null,
                     add column if not exists location text, add column if not exists expiry_date date;
alter table stock_movements add column if not exists supplier_id uuid references suppliers(id),
                            add column if not exists reason text, add column if not exists note text;

-- Receive stock (entry): raises quantity, optional weighted-average cost, optional supplier balance
create or replace function receive_stock(p_product uuid, p_qty numeric, p_supplier uuid, p_unit_cost numeric,
                                         p_reference text, p_note text, p_update_cost boolean default true, p_unpaid boolean default false)
returns numeric language plpgsql security definer set search_path = public as $$
declare pr products; v_cost numeric; v_new numeric;
begin
  if not (has_role('super_admin','manager','inventory_officer') or has_perm('stockadj')) then raise exception 'Not authorized'; end if;
  if p_qty <= 0 then raise exception 'Quantity must be positive'; end if;
  select * into pr from products where id = p_product for update;
  if not found then raise exception 'Product not found'; end if;
  v_cost := coalesce(p_unit_cost, pr.cost_price);
  if p_update_cost and p_unit_cost is not null then
    update products set cost_price = case when stock_qty > 0 then round((stock_qty * cost_price + p_qty * v_cost) / (stock_qty + p_qty), 2) else v_cost end where id = p_product;
  end if;
  update products set stock_qty = stock_qty + p_qty where id = p_product returning stock_qty into v_new;
  insert into stock_movements(product_id, move_type, qty_change, qty_after, unit_cost, reference, supplier_id, reason, note, created_by)
  values (p_product, 'purchase', p_qty, v_new, v_cost, p_reference, p_supplier, 'Received', p_note, auth.uid());
  if p_supplier is not null then
    update suppliers set balance = balance + case when p_unpaid then p_qty * v_cost else 0 end where id = p_supplier;
  end if;
  perform write_audit('STOCK_IN','products', p_product::text, jsonb_build_object('qty', p_qty, 'supplier', p_supplier, 'reference', p_reference));
  return v_new;
end $$;

-- Issue stock (exit): damaged, expired, lost, returned to supplier, internal use, samples
create or replace function issue_stock(p_product uuid, p_qty numeric, p_reason text, p_note text) returns numeric
language plpgsql security definer set search_path = public as $$
declare v_new numeric;
begin
  if not (has_role('super_admin','manager','inventory_officer') or has_perm('stockadj')) then raise exception 'Not authorized'; end if;
  if p_qty <= 0 then raise exception 'Quantity must be positive'; end if;
  if coalesce(trim(p_reason),'') = '' then raise exception 'A reason is required'; end if;
  update products set stock_qty = stock_qty - p_qty where id = p_product and stock_qty >= p_qty returning stock_qty into v_new;
  if v_new is null then raise exception 'Not enough stock'; end if;
  insert into stock_movements(product_id, move_type, qty_change, qty_after, reason, note, created_by)
  values (p_product, case p_reason when 'Damaged' then 'damage'::stock_move_type when 'Returned to supplier' then 'return_to_supplier'::stock_move_type else 'adjustment'::stock_move_type end,
          -p_qty, v_new, p_reason, p_note, auth.uid());
  perform write_audit('STOCK_OUT','products', p_product::text, jsonb_build_object('qty', p_qty, 'reason', p_reason));
  return v_new;
end $$;

-- The register: every entry (qty_in) and exit (qty_out) with who, when, and the party involved
create view stock_register with (security_invoker = true) as
select m.created_at, p.sku, p.name as product, m.move_type, coalesce(m.reason, m.move_type::text) as reason,
       greatest(m.qty_change, 0) as qty_in, greatest(-m.qty_change, 0) as qty_out, m.qty_after as balance_after,
       m.reference, coalesce(su.name, cu.name) as party, pr.full_name as done_by, m.note
from stock_movements m
join products p on p.id = m.product_id
left join suppliers su on su.id = m.supplier_id
left join sales s on s.receipt_no = m.reference
left join customers cu on cu.id = s.customer_id
left join profiles pr on pr.id = m.created_by;
