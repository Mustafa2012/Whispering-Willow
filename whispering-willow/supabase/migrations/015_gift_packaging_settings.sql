alter table store_settings
  add column if not exists gift_packaging_enabled boolean not null default false,
  add column if not exists gift_packaging_price numeric not null default 0 check (gift_packaging_price >= 0);
