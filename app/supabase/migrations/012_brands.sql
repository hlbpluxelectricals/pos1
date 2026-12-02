-- Run after 011. Product brands (like categories): create, rename, archive; each product has one optional brand.
create table brands (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) >= 2),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());
create unique index uq_brand_name on brands (lower(name)) where is_active;
create trigger trg_brands_upd before update on brands for each row execute function set_updated_at();
create trigger aud_brands after insert or update on brands for each row execute function audit_row_change();
-- Brands are archived (is_active = false), never deleted, and only when no active product uses them
create trigger trg_keep_brands before delete on brands for each row execute function forbid_delete();
create or replace function guard_brand_archive() returns trigger language plpgsql as $$
begin
  if old.is_active and not new.is_active and exists (select 1 from products where brand_id = old.id and is_active) then
    raise exception 'This brand still has products. Change their brand first.'; end if;
  return new;
end $$;
create trigger trg_brand_archive before update on brands for each row execute function guard_brand_archive();

alter table products add column if not exists brand_id uuid references brands(id) on delete set null;
create index if not exists idx_products_brand on products(brand_id);

alter table brands enable row level security;
create policy br_read  on brands for select using (auth_role() is not null);
create policy br_write on brands for all using (has_module('Products','E') or has_module('Products','C')) with check (has_module('Products','E') or has_module('Products','C'));

-- Product list with brand and category names for screens and exports
create or replace view products_with_brand with (security_invoker = true) as
select p.id, p.sku, p.name, b.name as brand, c.name as category, p.selling_price, p.stock_qty, p.reorder_level, p.is_active
from products p left join brands b on b.id = p.brand_id left join categories c on c.id = p.category_id;

-- Sales by brand (completed sales only)
create or replace view sales_by_brand with (security_invoker = true) as
select coalesce(b.name, 'No brand') as brand, date_trunc('day', s.created_at)::date as day, sum(si.qty) as units, sum(si.line_total) as sales
from sale_items si join sales s on s.id = si.sale_id and s.status = 'completed'
join products p on p.id = si.product_id left join brands b on b.id = p.brand_id
group by 1, 2;
