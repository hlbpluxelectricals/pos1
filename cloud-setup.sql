-- HLB PLUX Enterprise: shared cloud data (run ONCE in Supabase -> SQL Editor -> New query -> Run)
-- Your data is stored encrypted: the app encrypts it on your device with your shop key before sending it,
-- so Supabase only ever holds scrambled text. Nobody can read or change it without the shop key.

create table if not exists app_state (
  key text primary key, version bigint not null default 0, data jsonb not null,
  updated_at timestamptz not null default now(), updated_by text);
create table if not exists app_backups (
  id bigserial primary key, created_at timestamptz not null default now(), note text, data jsonb not null);
create table if not exists shop_secret (id int primary key default 1 check (id = 1), key_hash text not null);

-- Tables are locked: no direct access for the public key. Everything goes through the functions below.
alter table app_state enable row level security;
alter table app_backups enable row level security;
alter table shop_secret enable row level security;

create or replace function shop_ok(t text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from shop_secret where key_hash = encode(sha256(convert_to(coalesce(t, ''), 'utf8')), 'hex')) $$;
revoke all on function shop_ok(text) from public, anon, authenticated;

create or replace function sync_versions(t text) returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb := '{}'; x record;
begin
  if not shop_ok(t) then raise exception 'not authorized' using errcode = '28000'; end if;
  for x in select key, version from app_state loop r := r || jsonb_build_object(x.key, x.version); end loop;
  return r;
end $$;

create or replace function sync_get(t text, since jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb := '{}'; x record;
begin
  if not shop_ok(t) then raise exception 'not authorized' using errcode = '28000'; end if;
  for x in select key, version, data, updated_by, updated_at from app_state
           where version > coalesce((since ->> key)::bigint, -1) loop
    r := r || jsonb_build_object(x.key, jsonb_build_object('v', x.version, 'd', x.data, 'by', x.updated_by, 'at', x.updated_at));
  end loop;
  return r;
end $$;

-- Saves several parts in one all-or-nothing step. If another device saved any of these parts since this
-- device last looked, nothing is saved and 'conflict' is returned, so two devices can never overwrite each other silently.
create or replace function sync_save(t text, parts jsonb, base jsonb, who text) returns jsonb language plpgsql security definer set search_path = public as $$
declare k text; cur bigint; ver bigint; res jsonb := '{}';
begin
  if not shop_ok(t) then raise exception 'not authorized' using errcode = '28000'; end if;
  perform pg_advisory_xact_lock(hashtext('hlb_sync'));
  for k in select jsonb_object_keys(parts) loop
    select version into cur from app_state where key = k;
    if coalesce(cur, 0) <> coalesce((base ->> k)::bigint, 0) then
      return jsonb_build_object('ok', false, 'conflict', k);
    end if;
  end loop;
  for k in select jsonb_object_keys(parts) loop
    insert into app_state (key, version, data, updated_by) values (k, 1, parts -> k, who)
    on conflict (key) do update set version = app_state.version + 1, data = excluded.data, updated_by = excluded.updated_by, updated_at = now()
    returning version into ver;
    res := res || jsonb_build_object(k, ver);
  end loop;
  return jsonb_build_object('ok', true, 'versions', res);
end $$;

-- Copies everything as it is right now into a backup row (kept permanently).
create or replace function sync_snapshot(t text, note text) returns bigint language plpgsql security definer set search_path = public as $$
declare i bigint;
begin
  if not shop_ok(t) then raise exception 'not authorized' using errcode = '28000'; end if;
  insert into app_backups (note, data) select note, coalesce(jsonb_object_agg(key, jsonb_build_object('v', version, 'd', data)), '{}') from app_state returning id into i;
  return i;
end $$;

grant execute on function sync_versions(text), sync_get(text, jsonb), sync_save(text, jsonb, jsonb, text), sync_snapshot(text, text) to anon, authenticated;
notify pgrst, 'reload schema';  -- makes the new functions available straight away

-- After running this script, open the app -> "Connect to cloud" and follow the steps there.
-- The app will show you one more line to run (it stores the fingerprint of your shop key).
-- To restore a backup row, run in this editor: see CLOUD_SETUP.md ("Restoring a cloud backup").

-- ---------------------------------------------------------------------------------------------
-- Restoring a cloud backup (only if something went badly wrong; ask for help first):
--   1) list backups:   select id, created_at, note from app_backups order by id desc;
--   2) restore one (replace 12 with the backup id):
--      insert into app_state (key, version, data, updated_by)
--      select e.key, coalesce((select version from app_state s where s.key = e.key), 0) + 1, e.value -> 'd', 'restore'
--      from app_backups b, jsonb_each(b.data) e where b.id = 12
--      on conflict (key) do update set version = excluded.version, data = excluded.data, updated_at = now(), updated_by = 'restore';
--   All devices pick the restored data up within a few seconds.
