-- Run after 006. Editable roles, module permissions and per-user activity records.
create table roles (
  name text primary key, description text, is_system boolean not null default false,
  modules jsonb not null default '{}'::jsonb,        -- {"Products":"VCEX","Reports":"VX", ...}  V iew, C reate, E dit, D elete, e X port
  sales   jsonb not null default '{}'::jsonb,        -- {"discount":true,"refund":true,"delete":true,"viewactivity":true, ...}
  created_at timestamptz not null default now());
alter table roles enable row level security;
create policy roles_read  on roles for select using (auth_role() is not null);
create policy roles_write on roles for all using (has_role('super_admin') or has_perm('manageroles')) with check (has_role('super_admin') or has_perm('manageroles'));
create trigger aud_roles after insert or update or delete on roles for each row execute function audit_row_change();

-- Module-level check used by RLS / functions:  has_module('Products','E')
create or replace function has_module(p_module text, p_letter text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'super_admin' or position(p_letter in coalesce(permissions->'modules'->>p_module, '')) > 0
                   from profiles where id = auth.uid() and is_active), false)
$$;

-- Give a user a role's permissions (copied, so individual changes can still be made afterwards)
create or replace function apply_role(p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = public as $$
declare r roles;
begin
  if not (has_role('super_admin') or has_perm('manageroles')) then raise exception 'Not authorized'; end if;
  select * into r from roles where name = p_role;
  if not found then raise exception 'Unknown role'; end if;
  update profiles set permissions = jsonb_build_object('modules', r.modules, 'sales', r.sales) where id = p_user;
  perform write_audit('PERMISSIONS','profiles', p_user::text, jsonb_build_object('role_template', p_role));
end $$;

-- Who created products
alter table products add column if not exists created_by uuid references profiles(id);

-- Everything a user did: sales, stock movements, product/user changes, sign-ins
create view user_activity with (security_invoker = true) as
select a.user_id, a.created_at, a.action, a.entity, a.details::text as details from audit_logs a where a.user_id is not null
union all
select s.cashier_id, s.created_at, 'SALE', 'sales', s.receipt_no || ' · ' || s.total from sales s
union all
select m.created_by, m.created_at, 'STOCK_' || upper(m.move_type::text), 'products', m.qty_change || ' x ' || p.name from stock_movements m join products p on p.id = m.product_id where m.created_by is not null;
create policy audit_read_activity on audit_logs for select using (has_perm('viewactivity'));
