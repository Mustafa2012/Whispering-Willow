alter table public.order_items
  add column if not exists selected_color text;

update public.products as product
set inventory = (
  select jsonb_object_agg(
    coalesce(size, '__default__') || '::color::' || color,
    to_jsonb(case
      when color = product.colors[1] then coalesce(
        (product.inventory->>coalesce(size, '__default__'))::integer,
        0
      )
      else 0
    end)
  )
  from unnest(
    case
      when cardinality(coalesce(product.sizes, array[]::text[])) > 0 then product.sizes
      else array[null::text]
    end
  ) as product_sizes(size)
  cross join unnest(product.colors) as product_colors(color)
)
where cardinality(coalesce(product.colors, array[]::text[])) > 0
  and not exists (
    select 1
    from jsonb_object_keys(coalesce(product.inventory, '{}'::jsonb)) as inventory_keys(key)
    where inventory_keys.key like '%::color::%'
  );

create or replace function public.create_order_with_inventory(
  order_payload jsonb,
  order_items_payload jsonb
)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  item jsonb;
  stock_key text;
  requested_quantity integer;
  updated_rows integer;
  created_order_id bigint;
  created_order_number text;
begin
  if jsonb_typeof(order_items_payload) is distinct from 'array' then
    raise exception 'An order must contain a valid item list.';
  end if;
  if jsonb_array_length(order_items_payload) = 0 then
    raise exception 'An order must contain at least one item.';
  end if;

  for item in
    select value from jsonb_array_elements(order_items_payload) as order_items(value)
  loop
    requested_quantity := nullif(item->>'quantity', '')::integer;
    stock_key := coalesce(nullif(item->>'selected_size', ''), '__default__');
    if nullif(item->>'selected_color', '') is not null then
      stock_key := stock_key || '::color::' || (item->>'selected_color');
    end if;

    if requested_quantity is null or requested_quantity < 1 then
      raise exception 'Invalid order item quantity.';
    end if;

    update public.products
    set inventory = jsonb_set(
      coalesce(inventory, '{}'::jsonb),
      array[stock_key],
      to_jsonb((inventory->>stock_key)::integer - requested_quantity),
      true
    )
    where id = (item->>'product_id')::bigint
      and coalesce((inventory->>stock_key)::integer, 0) >= requested_quantity;

    get diagnostics updated_rows = row_count;
    if updated_rows = 0 then
      raise exception using
        errcode = 'P0001',
        message = format('OUT_OF_STOCK:%s:%s', item->>'product_id', stock_key);
    end if;
  end loop;

  insert into public.orders (
    user_id, customer_name, email, phone, address, payment_method,
    transaction_reference, proof_url, notes, gift_packaging, subtotal, discount,
    discount_code, delivery_charge, total, status, inventory_deducted
  )
  values (
    nullif(order_payload->>'user_id', '')::uuid,
    order_payload->>'customer_name',
    order_payload->>'email',
    order_payload->>'phone',
    order_payload->>'address',
    order_payload->>'payment_method',
    nullif(order_payload->>'transaction_reference', ''),
    nullif(order_payload->>'proof_url', ''),
    nullif(order_payload->>'notes', ''),
    coalesce((order_payload->>'gift_packaging')::boolean, false),
    (order_payload->>'subtotal')::numeric,
    (order_payload->>'discount')::numeric,
    nullif(order_payload->>'discount_code', ''),
    (order_payload->>'delivery_charge')::numeric,
    (order_payload->>'total')::numeric,
    order_payload->>'status',
    true
  )
  returning id, order_number into created_order_id, created_order_number;

  insert into public.order_items (
    order_id, product_id, name, price, quantity, selected_size, selected_color, total
  )
  select
    created_order_id,
    (item->>'product_id')::bigint,
    item->>'name',
    (item->>'price')::numeric,
    (item->>'quantity')::integer,
    nullif(item->>'selected_size', ''),
    nullif(item->>'selected_color', ''),
    (item->>'total')::numeric
  from jsonb_array_elements(order_items_payload) as order_items(item);

  return jsonb_build_object('id', created_order_id, 'order_number', created_order_number);
end;
$$;

create or replace function public.update_order_status_with_inventory(
  target_order_id bigint,
  target_status text,
  target_admin_notes text
)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  current_order public.orders%rowtype;
  order_item public.order_items%rowtype;
  stock_key text;
  updated_rows integer;
begin
  select * into current_order
  from public.orders
  where id = target_order_id
  for update;

  if not found then
    raise exception 'Order not found.';
  end if;

  if current_order.inventory_deducted and current_order.status is distinct from target_status then
    for order_item in
      select * from public.order_items where order_id = target_order_id
    loop
      if order_item.product_id is null then
        continue;
      end if;

      stock_key := coalesce(nullif(order_item.selected_size, ''), '__default__');
      if nullif(order_item.selected_color, '') is not null then
        stock_key := stock_key || '::color::' || order_item.selected_color;
      end if;

      if target_status = 'cancelled' then
        update public.products
        set inventory = jsonb_set(
          coalesce(inventory, '{}'::jsonb),
          array[stock_key],
          to_jsonb(coalesce((inventory->>stock_key)::integer, 0) + order_item.quantity),
          true
        )
        where id = order_item.product_id;
      elsif current_order.status = 'cancelled' then
        update public.products
        set inventory = jsonb_set(
          coalesce(inventory, '{}'::jsonb),
          array[stock_key],
          to_jsonb((inventory->>stock_key)::integer - order_item.quantity),
          true
        )
        where id = order_item.product_id
          and coalesce((inventory->>stock_key)::integer, 0) >= order_item.quantity;

        get diagnostics updated_rows = row_count;
        if updated_rows = 0 then
          raise exception using
            errcode = 'P0001',
            message = format('OUT_OF_STOCK:%s:%s', order_item.product_id, stock_key);
        end if;
      end if;
    end loop;
  end if;

  update public.orders
  set status = target_status,
      admin_notes = target_admin_notes
  where id = target_order_id;

  return jsonb_build_object('success', true);
end;
$$;

revoke all on function public.create_order_with_inventory(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_order_with_inventory(jsonb, jsonb) to service_role;
revoke all on function public.update_order_status_with_inventory(bigint, text, text) from public, anon, authenticated;
grant execute on function public.update_order_status_with_inventory(bigint, text, text) to service_role;

notify pgrst, 'reload schema';
