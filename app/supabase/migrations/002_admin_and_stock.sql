-- Run after 001. Multi-admin safety + stock summary.
create or replace function protect_last_super_admin() returns trigger language plpgsql as $$
begin
  if old.role = 'super_admin' and old.is_active
     and (tg_op = 'DELETE' or new.role <> 'super_admin' or not new.is_active)
     and (select count(*) from profiles where role = 'super_admin' and is_active and id <> old.id) = 0 then
    raise exception 'At least one active Super Administrator must remain';
  end if;
  return coalesce(new, old);
end $$;
create trigger trg_protect_last_admin before update or delete on profiles
  for each row execute function protect_last_super_admin();

-- Total stock: units, value at cost, value at retail (selling price)
create view stock_summary with (security_invoker = true) as
select count(*) filter (where track_stock) as product_count,
       coalesce(sum(stock_qty),0) as total_units,
       coalesce(sum(stock_qty * cost_price),0) as value_at_cost,
       coalesce(sum(stock_qty * selling_price),0) as value_at_retail,
       coalesce(sum(stock_qty * (selling_price - cost_price)),0) as potential_profit
from products where is_active and track_stock;
-- Shop-floor vs warehouse split arrives in Stage 4 (locations + stock_levels tables).
