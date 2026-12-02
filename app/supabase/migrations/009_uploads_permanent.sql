-- Run after 008. Every uploaded file is kept permanently and cannot be deleted or changed.
alter table import_batches add column if not exists file_path text, add column if not exists file_size bigint,
                           add column if not exists file_type text, add column if not exists menu text;

-- No client may delete import history or its error rows (replace the old "for all" policies)
drop policy if exists imp_all on import_batches;  drop policy if exists impe_all on import_errors;
create policy imp_read   on import_batches for select using (has_role('super_admin','manager','inventory_officer','accountant'));
create policy imp_insert on import_batches for insert with check (has_role('super_admin','manager','inventory_officer','accountant'));
create policy imp_update on import_batches for update using (has_role('super_admin','manager','inventory_officer','accountant')) with check (has_role('super_admin','manager','inventory_officer','accountant'));
create policy impe_read   on import_errors for select using (has_role('super_admin','manager','inventory_officer','accountant'));
create policy impe_insert on import_errors for insert with check (has_role('super_admin','manager','inventory_officer','accountant'));

-- Belt and braces: even a privileged connection cannot delete them by accident
create or replace function forbid_upload_delete() returns trigger language plpgsql as $$
begin raise exception 'Uploads and import history are permanent and cannot be deleted'; end $$;
create trigger trg_no_delete_batches before delete on import_batches for each row execute function forbid_upload_delete();
create trigger trg_no_delete_errors  before delete on import_errors  for each row execute function forbid_upload_delete();

-- Private storage bucket for the original files: insert + read only. No update or delete policy exists.
insert into storage.buckets (id, name, public) values ('uploads', 'uploads', false) on conflict (id) do nothing;
create policy uploads_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'uploads' and has_role('super_admin','manager','inventory_officer','accountant'));
create policy uploads_read on storage.objects for select to authenticated
  using (bucket_id = 'uploads' and has_role('super_admin','manager','inventory_officer','accountant'));
-- Client usage: upload to  uploads/<menu>/<batch_id>/<file name>, then store the path in import_batches.file_path.
