alter table public.profiles add column if not exists last_seen timestamptz;
grant update (last_seen) on public.profiles to authenticated;

alter table public.messages add column if not exists kind text not null default 'text';
alter table public.messages add column if not exists media_path text;
alter table public.messages add column if not exists reply_to bigint references public.messages(id) on delete set null;
alter table public.messages add column if not exists edited_at timestamptz;
alter table public.messages add column if not exists reactions jsonb not null default '{}'::jsonb;
alter table public.messages drop constraint if exists messages_kind_check;
alter table public.messages add constraint messages_kind_check check (kind in ('text','sticker','location','image','gif','video','voice'));
alter table public.messages drop constraint if exists media_own;
alter table public.messages add constraint media_own check (media_path is null or starts_with(media_path, sender_id::text || '/' || recipient_id::text || '/'));
grant insert (kind, media_path, reply_to) on public.messages to authenticated;
grant delete on public.messages to authenticated;
drop policy if exists m_del on public.messages;
create policy m_del on public.messages for delete to authenticated using (sender_id = auth.uid());

alter table public.statuses add column if not exists bg smallint not null default 0 check (bg between 0 and 7);
grant insert (bg) on public.statuses to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat', 'chat', false, 15728640, array['image/jpeg','image/gif','video/mp4','video/webm','video/quicktime','video/3gpp','audio/webm','audio/mp4','audio/ogg','audio/mpeg'])
on conflict (id) do update set allowed_mime_types = excluded.allowed_mime_types, file_size_limit = excluded.file_size_limit;
drop policy if exists chat_add on storage.objects;
create policy chat_add on storage.objects for insert to authenticated
  with check (bucket_id = 'chat' and (storage.foldername(name))[1] = auth.uid()::text and public.is_active());
drop policy if exists chat_read on storage.objects;
create policy chat_read on storage.objects for select to authenticated
  using (bucket_id = 'chat' and auth.uid()::text in ((storage.foldername(name))[1], (storage.foldername(name))[2]));
drop policy if exists chat_del on storage.objects;
create policy chat_del on storage.objects for delete to authenticated
  using (bucket_id = 'chat' and (storage.foldername(name))[1] = auth.uid()::text);
create table if not exists public.signals (
  id bigint generated always as identity primary key,
  sender_id uuid not null references public.profiles on delete cascade,
  recipient_id uuid not null references public.profiles on delete cascade,
  type text not null check (type in ('offer','answer','end')),
  data jsonb not null check (pg_column_size(data) < 60000),
  created_at timestamptz not null default now()
);
alter table public.signals enable row level security;
revoke all on public.signals from anon, authenticated;
grant select, insert (sender_id, recipient_id, type, data), delete on public.signals to authenticated;
drop policy if exists c_read on public.signals;
create policy c_read on public.signals for select to authenticated using (auth.uid() in (sender_id, recipient_id));
drop policy if exists c_del on public.signals;
create policy c_del on public.signals for delete to authenticated using (sender_id = auth.uid());
drop policy if exists c_add on public.signals;
create policy c_add on public.signals for insert to authenticated with check (
  sender_id = auth.uid() and public.is_active() and (
    type <> 'offer'
    or exists (select 1 from public.follows f where f.follower_id = signals.recipient_id and f.following_id = auth.uid())
    or exists (select 1 from public.messages m where m.sender_id = signals.recipient_id and m.recipient_id = auth.uid())));
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'signals') then
    alter publication supabase_realtime add table public.signals;
  end if;
end $$;
create or replace function public.edit_message(mid bigint, txt text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_active() then raise exception 'İcazə yoxdur'; end if;
  txt := btrim(txt);
  if char_length(txt) not between 1 and 2000 then raise exception 'Mesaj uzunluğu düzgün deyil'; end if;
  update messages set body = txt, edited_at = now() where id = mid and sender_id = auth.uid() and kind = 'text';
end $$;

create or replace function public.react_message(mid bigint, emoji text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_active() then raise exception 'İcazə yoxdur'; end if;
  if char_length(emoji) not between 1 and 8 then raise exception 'Emoji düzgün deyil'; end if;
  update messages set reactions = case
      when reactions ->> auth.uid()::text = emoji then reactions - auth.uid()::text
      else reactions || jsonb_build_object(auth.uid()::text, emoji) end
  where id = mid and auth.uid() in (sender_id, recipient_id);
end $$;

revoke execute on function public.edit_message(bigint, text), public.react_message(bigint, text) from public, anon;
grant execute on function public.edit_message(bigint, text), public.react_message(bigint, text) to authenticated;
