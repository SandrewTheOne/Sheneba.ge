begin;

create table public.member_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  headline text not null default '' check (char_length(headline) <= 120),
  bio text not null default '' check (char_length(bio) <= 1600),
  is_public boolean not null default false
);

create table public.member_work (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('project', 'post')),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null check (char_length(btrim(description)) between 1 and 4000),
  category text,
  project_type text,
  location text,
  budget numeric(12, 2) check (budget between 0 and 9999999999.99),
  image_path text unique check (starts_with(image_path, owner_id::text || '/')),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, owner_id),
  check (
    (kind = 'project' and category is not null and project_type is not null and location is not null)
    or (kind = 'post' and category is null and project_type is null and location is null and budget is null)
  )
);

create table public.member_collaborations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  work_id uuid,
  collaborator_name text not null check (char_length(btrim(collaborator_name)) between 1 and 120),
  role text not null default '' check (char_length(role) <= 100),
  note text not null default '' check (char_length(note) <= 500),
  worked_on date,
  created_at timestamptz not null default now(),
  foreign key (work_id, owner_id) references public.member_work (id, owner_id) on delete set null (work_id)
);

create index member_work_owner_kind_recent on public.member_work (owner_id, kind, created_at desc, id desc);
create index member_work_public_recent on public.member_work (kind, created_at desc, id desc) where is_published;
create index member_collaborations_owner_recent on public.member_collaborations (owner_id, worked_on desc nulls last, created_at desc, id desc);
create index member_collaborations_work on public.member_collaborations (work_id) where work_id is not null;

alter table public.member_profiles enable row level security;
alter table public.member_work enable row level security;
alter table public.member_collaborations enable row level security;

revoke all on public.member_profiles, public.member_work, public.member_collaborations from public, anon, authenticated;
grant select on public.member_profiles, public.member_work to anon, authenticated;
grant insert, update on public.member_profiles, public.member_work to authenticated;
grant select, insert, delete on public.member_collaborations to authenticated;

create policy "read public and own profiles" on public.member_profiles for select to anon, authenticated
  using (is_public or user_id = (select auth.uid()));
create policy "create own profile" on public.member_profiles for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "update own profile" on public.member_profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "read published and own work" on public.member_work for select to anon, authenticated
  using (is_published or owner_id = (select auth.uid()));
create policy "create own work" on public.member_work for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "update own work" on public.member_work for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "read own collaborations" on public.member_collaborations for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "record own collaborations" on public.member_collaborations for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "remove own collaborations" on public.member_collaborations for delete to authenticated
  using (owner_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('member-work', 'member-work', false, 4194304, array['image/jpeg', 'image/png', 'image/webp']);

create policy "read published and own work images" on storage.objects for select to anon, authenticated
  using (bucket_id = 'member-work' and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or exists (select 1 from public.member_work w where w.image_path = storage.objects.name and w.is_published)
  ));
create policy "upload own work images" on storage.objects for insert to authenticated
  with check (bucket_id = 'member-work' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "remove own unused work images" on storage.objects for delete to authenticated
  using (bucket_id = 'member-work' and (storage.foldername(name))[1] = (select auth.uid())::text
    and not exists (select 1 from public.member_work w where w.image_path = storage.objects.name));

commit;
