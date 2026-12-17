create table users (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  password_hash text not null,
  email text unique not null,
  phone text,
  anon_number int,
  email_verified boolean default false,
  is_frozen boolean default false,
  confess_cooldown_until timestamptz,
  supabase_auth_id uuid,
  created_at timestamptz default now()
);

create table posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  content text,
  image_url text,
  anon_number int,
  reply_count int default 0,
  is_hidden boolean default false,
  created_at timestamptz default now()
);

create table replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references posts(id) on delete cascade,
  user_id uuid references users(id) on delete cascade,
  content text,
  image_url text,
  anon_number int,
  created_at timestamptz default now()
);

create or replace function increment_reply_count(post_id uuid)
returns void language sql as $$
  update posts set reply_count = reply_count + 1 where id = post_id;
$$;

alter table users disable row level security;
alter table posts disable row level security;
alter table replies disable row level security;

insert into storage.buckets (id, name, public) values ('confession-images','confession-images', true);
create policy "public upload" on storage.objects for insert with check (bucket_id = 'confession-images');
create policy "public read" on storage.objects for select using (bucket_id = 'confession-images');
