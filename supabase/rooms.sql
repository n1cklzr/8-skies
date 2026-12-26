-- Playing with anybody: rooms whose host lets everyone in. Runs after ghosts.sql.
create table game.rooms (
  host text primary key references game.players (key) on delete cascade,
  code text not null check (code ~ '^[A-Z]{4}$'),
  game text not null check (game ~ '^[a-z]{2,10}$'),
  n smallint not null check (n between 1 and 8),
  made_at timestamptz not null default now(),
  at timestamptz not null default now()
);
alter table game.rooms enable row level security;
revoke all on game.rooms from public, anon, authenticated;

-- the host says every few seconds that the room is still open, and how many are in it. Nobody any more: the room goes off the list
create function public.player_room_open(p_token text, p_code text, p_game text, p_n int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text;
begin
  select key into me from game.players where session = game.hash(p_token);
  if me is null then return '{"error":"session"}'; end if;
  if coalesce(p_n, 0) < 1 then delete from game.rooms where host = me; return '{"ok":true}'; end if;
  if p_code is null or p_code !~ '^[A-Z]{4}$' or p_game is null or p_game !~ '^[a-z]{2,10}$' or p_n > 8 then return '{"error":"bad"}'; end if;
  insert into game.rooms (host, code, game, n) values (me, p_code, p_game, p_n)
    on conflict (host) do update set code = excluded.code, game = excluded.game, n = excluded.n, at = now(), made_at = case when game.rooms.code = excluded.code then game.rooms.made_at else now() end;
  delete from game.rooms where at < now() - interval '10 minutes';
  return '{"ok":true}';
end $$;

-- the open rooms that still have a place, the fullest first, and how many people are online
create function public.player_rooms(p_token text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me text; r jsonb;
begin
  select key into me from game.players where session = game.hash(p_token);
  if me is null then return '{"error":"session"}'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('code', q.code, 'game', q.game, 'n', q.n) order by q.n desc, q.made_at), '[]') into r
    from (select * from game.rooms where at > now() - interval '40 seconds' and n < 8 and host <> me order by n desc, made_at limit 10) q;
  return jsonb_build_object('ok', true, 'rooms', r, 'online', (select count(*) from game.players where seen_at > now() - interval '75 seconds'));
end $$;

revoke execute on function public.player_room_open(text, text, text, int), public.player_rooms(text) from public, authenticated;
grant execute on function public.player_room_open(text, text, text, int), public.player_rooms(text) to anon;
