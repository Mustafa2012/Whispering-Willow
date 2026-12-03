alter table store_settings
  add column if not exists announcement_bar_enabled boolean not null default true;

notify pgrst, 'reload schema';
