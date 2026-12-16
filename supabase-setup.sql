-- 1. Tabel konten website
create table if not exists public.site_content (
  id text primary key,
  content_html text not null,
  updated_at timestamptz not null default now()
);

alter table public.site_content enable row level security;

-- 2. Daftar akun administrator
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.admin_users enable row level security;

-- 3. Fungsi pemeriksaan administrator
create or replace function public.is_portfolio_admin()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_portfolio_admin() from public;
grant execute on function public.is_portfolio_admin() to authenticated;

-- 4. Hak membaca dan mengedit konten
drop policy if exists "Published website can read content"
on public.site_content;

create policy "Published website can read content"
on public.site_content
for select
to anon, authenticated
using (true);

drop policy if exists "Authenticated admins can manage content"
on public.site_content;

create policy "Only admins can manage content"
on public.site_content
for all
to authenticated
using (public.is_portfolio_admin())
with check (public.is_portfolio_admin());

-- 5. Bucket penyimpanan foto
insert into storage.buckets (
  id, name, public, file_size_limit, allowed_mime_types
)
values (
  'portfolio-media',
  'portfolio-media',
  true,
  8388608,
  array['image/jpeg','image/png','image/webp','image/gif']
)
on conflict (id) do update
set public = true,
    file_size_limit = 8388608,
    allowed_mime_types = array[
      'image/jpeg','image/png','image/webp','image/gif'
    ];

-- 6. Kebijakan akses foto
drop policy if exists "Public can view portfolio media"
on storage.objects;

create policy "Public can view portfolio media"
on storage.objects
for select
to public
using (bucket_id = 'portfolio-media');

drop policy if exists "Admins can upload portfolio media"
on storage.objects;

create policy "Admins can upload portfolio media"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'portfolio-media'
  and public.is_portfolio_admin()
);

drop policy if exists "Admins can update portfolio media"
on storage.objects;

create policy "Admins can update portfolio media"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'portfolio-media'
  and public.is_portfolio_admin()
)
with check (
  bucket_id = 'portfolio-media'
  and public.is_portfolio_admin()
);

drop policy if exists "Admins can delete portfolio media"
on storage.objects;

create policy "Admins can delete portfolio media"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'portfolio-media'
  and public.is_portfolio_admin()
);

-- Pengunjung dan pengguna login boleh membaca konten
grant select on table public.site_content to anon, authenticated;

-- Hak perubahan hanya diberikan kepada role login.
-- RLS tetap membatasi perubahan hanya untuk admin terdaftar.
grant insert, update, delete
on table public.site_content
to authenticated;
