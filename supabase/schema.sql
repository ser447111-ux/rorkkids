-- Run this entire file in Supabase > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text default '',
  price numeric(12,2) not null check (price >= 0),
  category text not null default 'Інше',
  image_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  phone text not null,
  city text not null,
  delivery text not null,
  comment text default '',
  items jsonb not null,
  total numeric(12,2) not null check (total >= 0),
  status text not null default 'new' check (status in ('new','confirmed','shipped','done','cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.store_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.store_admins enable row level security;

-- Security-definer helper: browser clients cannot grant themselves admin access.
create or replace function public.is_store_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.store_admins where user_id = auth.uid());
$$;

-- Visitors may read only active products.
create policy "Public can view active products" on public.products
for select to anon, authenticated using (active = true);

-- Admin users can manage all products. Create the admin user in Supabase Auth first.
create policy "Admins manage products" on public.products
for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());

-- Customers can submit orders; only signed-in admins can read/update them.
create policy "Visitors can place orders" on public.orders
for insert to anon, authenticated with check (true);

create policy "Admins can view orders" on public.orders
for select to authenticated using (public.is_store_admin());

create policy "Admins can update orders" on public.orders
for update to authenticated using (public.is_store_admin()) with check (public.is_store_admin());

-- Admin membership is managed only in the Supabase SQL editor by the project owner.
-- After creating the admin Auth user, add its UUID:
-- insert into public.store_admins(user_id) values ('YOUR-AUTH-USER-UUID');
