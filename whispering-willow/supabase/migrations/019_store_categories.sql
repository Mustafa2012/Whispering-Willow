create table if not exists public.store_categories (
  name text primary key check (length(btrim(name)) between 1 and 80),
  display_image text not null default '/placeholder.svg'
);

insert into public.store_categories (name, display_image)
values
  ('Bangles', '/images/categories/bangles.png'),
  ('Bracelets', '/images/categories/bracelets.png'),
  ('Earrings', '/images/categories/earrings.png'),
  ('Necklaces', '/images/categories/necklaces.png'),
  ('Rings', '/images/Opal stone ring.jpg'),
  ('Anklets', '/images/Gem Bracelet.jpg'),
  ('Accessories', '/images/heart earing.jpg')
on conflict (name) do nothing;

insert into public.store_categories (name, display_image)
select distinct on (lower(btrim(product.category)))
  btrim(product.category),
  coalesce(product.image, '/placeholder.svg')
from public.products as product
where btrim(product.category) <> ''
  and not exists (
    select 1
    from public.store_categories as category
    where lower(category.name) = lower(btrim(product.category))
  )
order by lower(btrim(product.category)), product.created_at desc;

create unique index if not exists store_categories_name_lower_idx
  on public.store_categories (lower(name));

alter table public.store_categories enable row level security;
revoke all on public.store_categories from public, anon, authenticated;
grant all on public.store_categories to service_role;

create or replace function public.update_store_category(
  old_name text,
  new_name text,
  category_image text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if length(btrim(new_name)) not between 1 and 80 or length(category_image) > 2048 or btrim(category_image) = '' then
    raise exception 'Invalid category name or image.';
  end if;

  if exists (
    select 1
    from public.store_categories
    where lower(name) = lower(btrim(new_name))
      and name <> old_name
  ) then
    raise exception 'CATEGORY_ALREADY_EXISTS';
  end if;

  update public.store_categories
  set name = btrim(new_name), display_image = btrim(category_image)
  where name = old_name;

  if not found then
    raise exception 'Category not found.';
  end if;

  update public.products
  set category = btrim(new_name)
  where lower(category) = lower(old_name);
end;
$$;

revoke all on function public.update_store_category(text, text, text) from public, anon, authenticated;
grant execute on function public.update_store_category(text, text, text) to service_role;
