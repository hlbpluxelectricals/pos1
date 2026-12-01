-- Run after 006. Product categories: add / rename / delete safely.
-- RLS already lets Super Admin, Manager and Inventory Officer write categories (001).
-- A category that still has products cannot be deleted (otherwise products would silently lose their category).
create or replace function protect_category_delete() returns trigger language plpgsql as $$
begin
  if exists (select 1 from products where category_id = old.id and is_active) then
    raise exception 'Category "%" still has products. Move them to another category first.', old.name;
  end if;
  return old;
end $$;
create trigger trg_protect_category before delete on categories for each row execute function protect_category_delete();

-- Names are unique ignoring case, so "Cables" and "cables" cannot both exist
create unique index if not exists uq_category_name_ci on categories (lower(name));
alter table categories add constraint category_name_len check (length(trim(name)) >= 2);

-- Every add / rename / delete is written to the audit log
create trigger aud_categories after insert or update or delete on categories for each row execute function audit_row_change();
