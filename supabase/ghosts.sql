-- Ghost races: everybody's quickest drive in each world. Runs after friends.sql.
create table game.ghosts (
  key text not null references game.players (key) on delete cascade,
  world smallint not null check (world between 0 and 7),
  ms int not null check (ms between 14000 and 300000),
  car text not null,
  cfg jsonb not null,
  tape text not null,
  at timestamptz not null default now(),
  primary key (key, world)
);
create index ghosts_fast on game.ghosts (world, ms);
alter table game.ghosts enable row level security;
revoke all on game.ghosts from public, anon, authenticated;

-- your own time, your friends' and the best of all
create function public.player_ghosts(p_token text, p_world int) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me text; r jsonb;
begin
  select key into me from game.players where session = game.hash(p_token);
  if me is null then return '{"error":"session"}'; end if;
  if p_world is null or p_world not between 0 and 7 then return '{"error":"bad"}'; end if;
  with top as (select key from game.ghosts where world = p_world order by ms, at limit 1),
  l as (select g.key, g.ms, g.car, p.name from game.ghosts g join game.players p on p.key = g.key
    where g.world = p_world and (g.key = me or g.key in (select key from top) or game.are_friends(me, g.key)) order by g.ms limit 40)
  select coalesce(jsonb_agg(jsonb_build_object('n', l.name, 'ms', l.ms, 'c', l.car, 'me', l.key = me, 'top', l.key in (select key from top)) order by l.ms), '[]') into r from l;
  return jsonb_build_object('ok', true, 'rows', r);
end $$;

-- the whole drive of one of them
create function public.player_ghost(p_token text, p_world int, p_name text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me text; o text := lower(coalesce(p_name, '')); g game.ghosts;
begin
  select key into me from game.players where session = game.hash(p_token);
  if me is null then return '{"error":"session"}'; end if;
  if o <> me and not game.are_friends(me, o) and o is distinct from (select key from game.ghosts where world = p_world order by ms, at limit 1) then return '{"error":"nobody"}'; end if;
  select * into g from game.ghosts where key = o and world = p_world;
  if g.key is null then return '{"error":"nobody"}'; end if;
  return jsonb_build_object('ok', true, 'ms', g.ms, 'car', g.car, 'cfg', g.cfg, 'tape', g.tape);
end $$;

create function public.player_ghost_save(p_token text, p_world int, p_ms int, p_car text, p_cfg text, p_tape text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text; j jsonb;
begin
  select key into me from game.players where session = game.hash(p_token) for update;
  if me is null then return '{"error":"session"}'; end if;
  if p_world is null or p_world not between 0 and 7 or p_ms is null or p_ms not between 14000 and 300000 or p_car is null or p_car !~ '^[a-z0-9]{2,12}$'
    or p_tape is null or p_tape !~ '^[A-Za-z0-9+/]+={0,2}$' or length(p_tape) not between 80 and 8000 or p_cfg is null or octet_length(p_cfg) > 1500 then return '{"error":"bad"}'; end if;
  -- two bytes for every fifth of a second
  if abs(length(p_tape) * 3 / 8 - p_ms / 200) > 6 then return '{"error":"bad"}'; end if;
  begin j := p_cfg::jsonb; exception when others then return '{"error":"bad"}'; end;
  if jsonb_typeof(j) <> 'object' then return '{"error":"bad"}'; end if;
  if game.busy('ghost', 200) then return '{"error":"wait"}'; end if;
  insert into game.tries (who, kind) values (game.visitor(), 'ghost');
  insert into game.ghosts (key, world, ms, car, cfg, tape) values (me, p_world, p_ms, p_car, j, p_tape)
    on conflict (key, world) do update set ms = excluded.ms, car = excluded.car, cfg = excluded.cfg, tape = excluded.tape, at = now() where excluded.ms < game.ghosts.ms;
  return '{"ok":true}';
end $$;

revoke execute on all functions in schema game from public, anon, authenticated;
revoke execute on function public.player_ghosts(text, int), public.player_ghost(text, int, text), public.player_ghost_save(text, int, int, text, text, text) from public, authenticated;
grant execute on function public.player_ghosts(text, int), public.player_ghost(text, int, text), public.player_ghost_save(text, int, int, text, text, text) to anon;
