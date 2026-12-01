update products as product
set inventory = (
  case
    when cardinality(coalesce(product.sizes, array[]::text[])) > 0 then (
      select jsonb_object_agg(size, '1'::jsonb)
      from unnest(product.sizes) as product_sizes(size)
    )
    else jsonb_build_object('__default__', 1)
  end
) || coalesce(product.inventory, '{}'::jsonb);
