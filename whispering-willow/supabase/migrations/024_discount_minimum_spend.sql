alter table discount_codes
  add column if not exists minimum_spend numeric not null default 0 check (minimum_spend >= 0);
