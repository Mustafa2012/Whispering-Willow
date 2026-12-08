alter table public.orders
  add column if not exists tracking_token text;

create unique index if not exists orders_tracking_token_idx
  on public.orders (tracking_token)
  where tracking_token is not null;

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
    transaction_reference, proof_url, notes, gift_packaging, gift_note,
    tracking_token, subtotal, discount, discount_code, delivery_charge, total,
    status, inventory_deducted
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
    nullif(order_payload->>'gift_note', ''),
    nullif(order_payload->>'tracking_token', ''),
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
    (item_data->>'product_id')::bigint,
    item_data->>'name',
    (item_data->>'price')::numeric,
    (item_data->>'quantity')::integer,
    nullif(item_data->>'selected_size', ''),
    nullif(item_data->>'selected_color', ''),
    (item_data->>'total')::numeric
  from jsonb_array_elements(order_items_payload) as order_items(item_data);

  return jsonb_build_object('id', created_order_id, 'order_number', created_order_number);
end;
$$;

revoke all on function public.create_order_with_inventory(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_order_with_inventory(jsonb, jsonb) to service_role;

notify pgrst, 'reload schema';
