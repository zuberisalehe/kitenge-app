-- Kitenge House shared shop database.
-- Run this once in the Supabase SQL Editor for your project.

create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 100),
  owner_id uuid not null references auth.users(id) on delete cascade,
  invite_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 18)),
  state jsonb not null default '{"products":[],"sales":[],"debts":[],"notifications":[],"readAlerts":[]}'::jsonb,
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);

create table if not exists public.shop_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  shop_id uuid not null references public.shops(id) on delete cascade,
  role text not null check (role in ('admin', 'seller')),
  display_name text not null default '',
  created_at timestamptz not null default now()
);

alter table public.shops enable row level security;
alter table public.shop_members enable row level security;

-- Clients cannot read or update raw shop rows. They must use the scoped RPCs below.
revoke all on public.shops from anon, authenticated;
revoke all on public.shop_members from anon, authenticated;

create or replace function public.get_my_shop()
returns table (
  shop_id uuid,
  shop_name text,
  member_role text,
  display_name text,
  state jsonb,
  version bigint,
  invite_code text
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id,
         s.name,
         m.role,
         m.display_name,
         case when m.role = 'admin' then s.state else jsonb_build_object(
           'products', coalesce(s.state->'products', '[]'::jsonb),
           'sales', '[]'::jsonb,
           'debts', '[]'::jsonb,
           'notifications', '[]'::jsonb,
           'readAlerts', '[]'::jsonb
         ) end,
         s.version,
         case when m.role = 'admin' then s.invite_code else null end
  from public.shop_members m
  join public.shops s on s.id = m.shop_id
  where m.user_id = auth.uid()
  limit 1;
$$;

create or replace function public.create_shop(p_name text, p_display_name text, p_state jsonb)
returns table (shop_id uuid, invite_code text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_code text;
begin
  if auth.uid() is null then raise exception 'Tafadhali ingia kwanza.'; end if;
  if exists (select 1 from public.shop_members where user_id = auth.uid()) then
    raise exception 'Akaunti hii tayari imeunganishwa na duka.';
  end if;
  if p_state is null or jsonb_typeof(p_state) <> 'object' then
    raise exception 'Taarifa za duka si sahihi.';
  end if;

  insert into public.shops (name, owner_id, state)
  values (trim(p_name), auth.uid(), p_state)
  returning id, shops.invite_code into v_id, v_code;

  insert into public.shop_members (user_id, shop_id, role, display_name)
  values (auth.uid(), v_id, 'admin', coalesce(nullif(trim(p_display_name), ''), 'Msimamizi'));

  return query select v_id, v_code;
end;
$$;

create or replace function public.join_shop(p_invite_code text, p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_shop_id uuid;
begin
  if auth.uid() is null then raise exception 'Tafadhali ingia kwanza.'; end if;
  if exists (select 1 from public.shop_members where user_id = auth.uid()) then
    raise exception 'Akaunti hii tayari imeunganishwa na duka.';
  end if;
  select s.id into v_shop_id
  from public.shops s
  where s.invite_code = upper(trim(p_invite_code));
  if v_shop_id is null then raise exception 'Msimbo wa kujiunga si sahihi.'; end if;

  insert into public.shop_members (user_id, shop_id, role, display_name)
  values (auth.uid(), v_shop_id, 'seller', coalesce(nullif(trim(p_display_name), ''), 'Muuzaji'));
  return v_shop_id;
end;
$$;

create or replace function public.admin_save_state(p_shop_id uuid, p_state jsonb, p_expected_version bigint)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_version bigint;
begin
  if not exists (
    select 1 from public.shop_members m
    where m.shop_id = p_shop_id and m.user_id = auth.uid() and m.role = 'admin'
  ) then raise exception 'Msimamizi pekee ndiye anayeweza kusasisha mipangilio ya duka.'; end if;
  if p_state is null or jsonb_typeof(p_state) <> 'object' then raise exception 'Taarifa za duka si sahihi.'; end if;

  update public.shops s
  set state = p_state, version = s.version + 1, updated_at = now()
  where s.id = p_shop_id and s.version = p_expected_version
  returning s.version into v_version;
  if v_version is null then
    raise exception using errcode = '40001', message = 'Taarifa za duka zimebadilika kwenye kifaa kingine. Zimeburudishwa; jaribu tena.';
  end if;
  return v_version;
end;
$$;

create or replace function public.record_sale(
  p_shop_id uuid,
  p_customer text,
  p_payment text,
  p_due_date date,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_state jsonb;
  v_products jsonb;
  v_sales jsonb;
  v_debts jsonb;
  v_notifications jsonb;
  v_read_alerts jsonb;
  v_line jsonb;
  v_product jsonb;
  v_item jsonb;
  v_sale jsonb;
  v_product_id text;
  v_alert_id text;
  v_idx integer;
  v_stock numeric;
  v_qty numeric;
  v_price numeric;
  v_total numeric := 0;
  v_after numeric;
  v_sale_id text;
  v_customer text;
  v_seller text;
  v_sale_items jsonb := '[]'::jsonb;
begin
  select m.display_name into v_seller from public.shop_members m
  where m.shop_id = p_shop_id and m.user_id = auth.uid() and m.role in ('admin', 'seller');
  if not found then raise exception 'Akaunti hii haina ruhusa ya kurekodi mauzo kwenye duka hili.'; end if;
  if p_payment is null or p_payment not in ('Taslimu', 'M-Pesa', 'Deni') then raise exception 'Njia ya malipo si sahihi.'; end if;
  if p_payment = 'Deni' and (p_customer is null or trim(p_customer) = '' or lower(trim(p_customer)) = 'walk-in') then
    raise exception 'Weka jina la mteja anayedaiwa.';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Weka angalau bidhaa moja kwenye mauzo.';
  end if;
  if jsonb_array_length(p_items) > 40 then raise exception 'Mauzo haya yana bidhaa nyingi kupita kiasi.'; end if;

  select s.state into v_state
  from public.shops s where s.id = p_shop_id for update;
  if v_state is null then raise exception 'Duka halijapatikana.'; end if;

  v_products := coalesce(v_state->'products', '[]'::jsonb);
  for v_line in select value from jsonb_array_elements(p_items)
  loop
    v_product_id := v_line->>'productId';
    v_qty := (v_line->>'qty')::numeric;
    if v_product_id is null or v_qty <= 0 or mod(v_qty * 2, 1) <> 0 then
      raise exception 'Kiasi cha bidhaa si sahihi.';
    end if;
    select (ordinality - 1)::integer, value into v_idx, v_product
    from jsonb_array_elements(v_products) with ordinality
    where value->>'id' = v_product_id;
    if v_product is null then raise exception 'Bidhaa haipatikani tena; burudisha ukurasa.'; end if;
    v_stock := (v_product->>'stock')::numeric;
    if v_stock < v_qty then raise exception 'Stock ya % haitoshi.', v_product->>'name'; end if;
    if coalesce(v_product->>'unit', '') <> 'mita' and mod(v_qty, 1) <> 0 then
      raise exception 'Bidhaa hii inauzwa kwa vipande vizima.';
    end if;
    v_price := (v_product->>'price')::numeric;
    v_after := v_stock - v_qty;
    v_item := jsonb_build_object('productId', v_product_id, 'name', v_product->>'name', 'qty', v_qty, 'price', v_price, 'unit', v_product->>'unit');
    v_sale_items := v_sale_items || jsonb_build_array(v_item);
    v_total := v_total + (v_qty * v_price);
    v_products := jsonb_set(v_products, array[v_idx::text, 'stock'], to_jsonb(v_after), false);

    if v_stock > coalesce((v_product->>'lowStock')::numeric, 0) and v_after <= coalesce((v_product->>'lowStock')::numeric, 0) then
      v_alert_id := 'stock-' || v_product_id;
      select coalesce(jsonb_agg(value), '[]'::jsonb) into v_notifications
      from jsonb_array_elements(coalesce(v_state->'notifications', '[]'::jsonb)) as n(value)
      where value->>'id' <> v_alert_id;
      v_notifications := v_notifications || jsonb_build_array(jsonb_build_object(
        'id', v_alert_id, 'kind', 'stock',
        'title', case when v_after <= 0 then 'Bidhaa imeisha' else 'Stock imefika kiwango cha chini' end,
        'body', (v_product->>'name') || ' imebaki ' || v_after::text || ' ' || coalesce(v_product->>'unit', '') || '.',
        'date', now()
      ));
      select coalesce(jsonb_agg(value), '[]'::jsonb) into v_read_alerts
      from jsonb_array_elements_text(coalesce(v_state->'readAlerts', '[]'::jsonb)) as a(value)
      where value <> v_alert_id;
      v_state := jsonb_set(v_state, '{notifications}', v_notifications, true);
      v_state := jsonb_set(v_state, '{readAlerts}', coalesce(v_read_alerts, '[]'::jsonb), true);
    end if;
    v_product := null;
  end loop;

  v_customer := coalesce(nullif(trim(p_customer), ''), 'Walk-in');
  v_sale_id := 'KH-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  v_sale := jsonb_build_object(
    'id', v_sale_id, 'date', now(), 'customer', v_customer,
    'items', v_sale_items, 'total', v_total,
    'payment', p_payment,
    'status', case when p_payment = 'Deni' then 'credit' else 'paid' end,
    'seller', coalesce(nullif(trim(v_seller), ''), 'Muuzaji')
  );

  v_state := jsonb_set(v_state, '{products}', v_products, true);
  v_sales := coalesce(v_state->'sales', '[]'::jsonb) || jsonb_build_array(v_sale);
  v_state := jsonb_set(v_state, '{sales}', v_sales, true);
  if p_payment = 'Deni' then
    v_debts := coalesce(v_state->'debts', '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'id', 'd-' || replace(gen_random_uuid()::text, '-', ''),
      'type', 'receivable', 'party', v_customer, 'amount', v_total, 'paid', 0,
      'note', 'Mauzo ' || v_sale_id,
      'dueDate', coalesce(p_due_date, current_date + 7), 'date', now()
    ));
    v_state := jsonb_set(v_state, '{debts}', v_debts, true);
  end if;

  update public.shops s
  set state = v_state, version = s.version + 1, updated_at = now()
  where s.id = p_shop_id;
  return v_sale;
end;
$$;

-- Remove default public execution, then grant only the RPCs used by the app.
revoke all on function public.get_my_shop() from public, anon;
revoke all on function public.create_shop(text, text, jsonb) from public, anon;
revoke all on function public.join_shop(text, text) from public, anon;
revoke all on function public.admin_save_state(uuid, jsonb, bigint) from public, anon;
revoke all on function public.record_sale(uuid, text, text, date, jsonb) from public, anon;
grant execute on function public.get_my_shop() to authenticated;
grant execute on function public.create_shop(text, text, jsonb) to authenticated;
grant execute on function public.join_shop(text, text) to authenticated;
grant execute on function public.admin_save_state(uuid, jsonb, bigint) to authenticated;
grant execute on function public.record_sale(uuid, text, text, date, jsonb) to authenticated;
