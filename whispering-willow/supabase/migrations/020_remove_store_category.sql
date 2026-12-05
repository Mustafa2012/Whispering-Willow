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

    update public.products
    set category = btrim(reassign_to)
    where lower(category) = lower(btrim(category_name));
  elsif exists (
    select 1
    from public.products
    where lower(category) = lower(btrim(category_name))
  ) then
    raise exception 'CATEGORY_HAS_PRODUCTS';
  end if;

  delete from public.store_categories
  where lower(name) = lower(btrim(category_name));
end;
$$;

revoke all on function public.remove_store_category(text, text) from public, anon, authenticated;
grant execute on function public.remove_store_category(text, text) to service_role;
