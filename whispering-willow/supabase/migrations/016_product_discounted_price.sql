alter table products add column if not exists discounted_price numeric;

notify pgrst, 'reload schema';
