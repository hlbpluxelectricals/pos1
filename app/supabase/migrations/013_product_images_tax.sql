-- Run after 012. Product photos, and tax that only applies when a rate is set.
alter table products add column if not exists image_path text;      -- path inside the 'product-images' bucket
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', false) on conflict (id) do nothing;
create policy pimg_read   on storage.objects for select to authenticated using (bucket_id = 'product-images');
create policy pimg_insert on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and (has_module('Products','C') or has_module('Products','E')));
create policy pimg_update on storage.objects for update to authenticated using (bucket_id = 'product-images' and has_module('Products','E'));
-- Client usage: resize the photo in the browser (about 480 px, JPEG), upload to product-images/<product id>.jpg, store the path in products.image_path.

-- Tax is optional: with tax_rate = 0 (the default) complete_sale() adds no tax and receipts show no tax line.
alter table business_settings alter column tax_rate set default 0;
comment on column business_settings.tax_rate is 'Percent. 0 = no tax is applied or shown.';
-- Products here do not expire; products.expiry_date is kept for old data but is no longer used by the app.
comment on column products.expiry_date is 'Unused: the shop sells non-perishable goods.';
