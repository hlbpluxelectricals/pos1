-- Run after 002. "Delete" for records with history = archive (is_active=false), so receipts,
-- stock history and reports never break. Expenses can be hard-deleted (RLS + audit trigger cover it).
drop index if exists uq_customer_phone;
create unique index uq_customer_phone on customers(phone) where phone is not null and is_active;

create or replace function archive_record(p_entity text, p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_name text; v_bal numeric;
begin
  if p_entity = 'product' then
    if not has_role('super_admin','manager','inventory_officer') then raise exception 'Not authorized'; end if;
    update products set is_active = false where id = p_id returning name into v_name;
  elsif p_entity = 'customer' then
    if not has_role('super_admin','manager') then raise exception 'Not authorized'; end if;
    select balance into v_bal from customers where id = p_id;
    if coalesce(v_bal,0) > 0 then raise exception 'Customer still owes %. Clear the balance first.', v_bal; end if;
    update customers set is_active = false where id = p_id returning name into v_name;
  elsif p_entity = 'supplier' then
    if not has_role('super_admin','manager','inventory_officer') then raise exception 'Not authorized'; end if;
    select balance into v_bal from suppliers where id = p_id;
    if coalesce(v_bal,0) > 0 then raise exception 'You still owe this supplier %. Record the payment first.', v_bal; end if;
    update suppliers set is_active = false where id = p_id returning name into v_name;
  else raise exception 'Unknown entity';
  end if;
  if v_name is null then raise exception 'Record not found'; end if;
  perform write_audit('DELETE', p_entity, p_id::text, jsonb_build_object('name', v_name));
end $$;
-- Client usage: await sb.rpc('archive_record', { p_entity: 'product', p_id: id })
