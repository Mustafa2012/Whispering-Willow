alter table public.products
  add column if not exists categories text[] not null default '{}';

update public.products
set categories = array[category]
where cardinality(categories) = 0 and btrim(category) <> '';

do $$
begin
  alter table public.products
    add constraint products_categories_max_two check (cardinality(categories) <= 2);
exception
  when duplicate_object then null;
end $$;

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

  update public.products as product
  set categories = array(
        select case
          when lower(btrim(category_value)) = lower(old_name) then btrim(new_name)
          else btrim(category_value)
        end
        from unnest(coalesce(nullif(product.categories, '{}'::text[]), array[product.category]))
          with ordinality as assigned_categories(category_value, position)
        order by position
      ),
      category = case
        when lower(product.category) = lower(old_name) then btrim(new_name)
        else product.category
      end
  where lower(product.category) = lower(old_name)
     or exists (
       select 1
       from unnest(product.categories) as assigned_categories(category_value)
       where lower(btrim(category_value)) = lower(old_name)
     );
end;
$$;

revoke all on function public.update_store_category(text, text, text) from public, anon, authenticated;
grant execute on function public.update_store_category(text, text, text) to service_role;

create or replace function public.remove_store_category(
  category_name text,
  reassign_to text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.store_categories
    where lower(name) = lower(btrim(category_name))
  ) then
    raise exception 'CATEGORY_NOT_FOUND';
  end if;

  if reassign_to is not null then
    if lower(btrim(category_name)) = lower(btrim(reassign_to)) or not exists (
      select 1
      from public.store_categories
      where lower(name) = lower(btrim(reassign_to))
        and lower(name) <> lower(btrim(category_name))
    ) then
      raise exception 'INVALID_DESTINATION_CATEGORY';
    end if;

    update public.products as product
    set categories = (
          select array_agg(value order by first_position)
          from (
            select value, min(position) as first_position
            from unnest(
              array_append(
                array(
                  select btrim(category_value)
                  from unnest(coalesce(nullif(product.categories, '{}'::text[]), array[product.category]))
                    with ordinality as assigned_categories(category_value, position)
                  where lower(btrim(category_value)) <> lower(btrim(category_name))
                  order by position
                ),
                btrim(reassign_to)
              )
            ) with ordinality as reassigned_categories(value, position)
            group by lower(value), value
            order by min(position)
            limit 2
          ) distinct_categories
        ),
        category = case
          when lower(product.category) = lower(btrim(category_name)) then btrim(reassign_to)
          else product.category
        end
    where lower(product.category) = lower(btrim(category_name))
       or exists (
         select 1
         from unnest(product.categories) as assigned_categories(category_value)
         where lower(btrim(category_value)) = lower(btrim(category_name))
       );
  elsif exists (
    select 1
    from public.products as product
    where lower(product.category) = lower(btrim(category_name))
       or exists (
         select 1
         from unnest(product.categories) as assigned_categories(category_value)
         where lower(btrim(category_value)) = lower(btrim(category_name))
       )
  ) then
    raise exception 'CATEGORY_HAS_PRODUCTS';
  end if;

  delete from public.store_categories
  where lower(name) = lower(btrim(category_name));
end;
$$;

revoke all on function public.remove_store_category(text, text) from public, anon, authenticated;
grant execute on function public.remove_store_category(text, text) to service_role;

notify pgrst, 'reload schema';
