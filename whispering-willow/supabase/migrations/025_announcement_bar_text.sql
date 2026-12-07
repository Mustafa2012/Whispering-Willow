alter table store_settings
  add column if not exists announcement_bar_text text not null default ''
  check (char_length(announcement_bar_text) <= 300);

notify pgrst, 'reload schema';
