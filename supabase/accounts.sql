-- Accounts for 8 Skies. The tables live in a schema the web cannot see; the game can only call the player_ functions below.
create schema if not exists game;
revoke all on schema game from public, anon, authenticated;

create table game.players (
  key text primary key check (key ~ '^[a-z0-9_]{3,14}$'),
  name text not null,
  pass text not null,                          -- bcrypt
  session bytea unique,                        -- sha256 of the one token that is logged in
  rev int not null default 0,                  -- goes up with every save, so an old copy never overwrites a newer one
  mark text not null default '',               -- names the last save, so a phone recognises its own when the answer got lost
  coins bigint not null default 0,
  gift bigint not null default 0,              -- coins from the owner, waiting to be collected
  room bigint not null default 60000,          -- how many coins can still be earned right now; refills with time
  save jsonb,
  fails int not null default 0,
  locked_until timestamptz,
  made_at timestamptz not null default now(),
  saved_at timestamptz not null default now()
);
alter table game.players enable row level security;

create table game.tries (who bytea not null, kind text not null, at timestamptz not null default now());
create index tries_who on game.tries (who, kind, at);
alter table game.tries enable row level security;
revoke all on all tables in schema game from public, anon, authenticated;

create function game.hash(t text) returns bytea language sql immutable set search_path = '' as $$ select extensions.digest(coalesce(t, ''), 'sha256') $$;

-- the caller's address, scrambled, only to slow down guessing; forgotten after a day
create function game.visitor() returns bytea language plpgsql stable set search_path = '' as $$
declare h json := nullif(current_setting('request.headers', true), '')::json;
begin return game.hash('8 skies ' || coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1), '?')); end $$;

create function game.busy(k text, most int) returns boolean language plpgsql set search_path = '' as $$
begin
  delete from game.tries where at < now() - interval '1 day';
  return (select count(*) from game.tries t where t.who = game.visitor() and t.kind = k and t.at > now() - interval '1 hour') >= most;
end $$;

create function game.state(p game.players) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('ok', true, 'name', p.name, 'rev', p.rev, 'mark', p.mark, 'coins', p.coins, 'gift', p.gift, 'save', p.save) $$;

create function public.player_signup(p_name text, p_pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p game.players; t text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  if p_name is null or p_name !~ '^[A-Za-z0-9_]{3,14}$' then return '{"error":"name"}'; end if;
  if p_pass is null or length(p_pass) < 6 or octet_length(p_pass) > 72 then return '{"error":"pass"}'; end if;
  if game.busy('signup', 20) then return '{"error":"wait"}'; end if;
  insert into game.players (key, name, pass, session) values (lower(p_name), p_name, extensions.crypt(p_pass, extensions.gen_salt('bf', 10)), game.hash(t))
    on conflict (key) do nothing returning * into p;
  if p.key is null then return '{"error":"taken"}'; end if;
  insert into game.tries (who, kind) values (game.visitor(), 'signup');
  return game.state(p) || jsonb_build_object('token', t);
end $$;

create function public.player_login(p_name text, p_pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p game.players; t text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  if game.busy('login', 40) then return '{"error":"wait"}'; end if;
  select * into p from game.players where key = lower(coalesce(p_name, '')) for update;
  if p.key is not null and p.locked_until > now() then return '{"error":"wait"}'; end if;
  if p.key is null or p_pass is null or octet_length(p_pass) > 72 or p.pass <> extensions.crypt(p_pass, p.pass) then
    insert into game.tries (who, kind) values (game.visitor(), 'login');
    update game.players set fails = case when fails >= 9 then 0 else fails + 1 end, locked_until = case when fails >= 9 then now() + interval '5 minutes' end where key = p.key;
    return '{"error":"wrong"}';
  end if;
  update game.players set session = game.hash(t), fails = 0, locked_until = null where key = p.key returning * into p;
  return game.state(p) || jsonb_build_object('token', t);
end $$;

-- what is saved online; the progress itself is left out when the phone already has this version
create function public.player_open(p_token text, p_rev int) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare p game.players;
begin
  select * into p from game.players where session = game.hash(p_token);
  if p.key is null then return '{"error":"session"}'; end if;
  if p.rev = p_rev then p.save := null; end if;
  return game.state(p);
end $$;

create function public.player_save(p_token text, p_rev int, p_mark text, p_coins bigint, p_gift bigint, p_save text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p game.players; j jsonb; g bigint; r bigint; c bigint;
begin
  select * into p from game.players where session = game.hash(p_token) for update;
  if p.key is null then return '{"error":"session"}'; end if;
  if p.rev is distinct from p_rev then return jsonb_build_object('error', 'stale', 'rev', p.rev, 'mark', p.mark); end if;
  if p_save is null or octet_length(p_save) > 60000 or p_coins is null then return '{"error":"bad"}'; end if;
  begin j := p_save::jsonb; exception when others then return '{"error":"bad"}'; end;
  if jsonb_typeof(j) <> 'object' then return '{"error":"bad"}'; end if;
  g := least(greatest(coalesce(p_gift, 0), 0), p.gift);
  r := least(150000, p.room + floor(extract(epoch from now() - p.saved_at) * 100)::bigint);
  c := greatest(-1000000, least(p_coins, p.coins + g + r));
  update game.players set rev = rev + 1, mark = left(coalesce(p_mark, ''), 40), coins = c, gift = gift - g, room = r - greatest(0, c - p.coins - g), save = j, saved_at = now() where key = p.key returning * into p;
  return jsonb_build_object('ok', true, 'rev', p.rev, 'coins', p.coins);
end $$;

create function public.player_password(p_token text, p_old text, p_new text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p game.players;
begin
  if game.busy('login', 40) then return '{"error":"wait"}'; end if;
  select * into p from game.players where session = game.hash(p_token) for update;
  if p.key is null then return '{"error":"session"}'; end if;
  if p_new is null or length(p_new) < 6 or octet_length(p_new) > 72 then return '{"error":"pass"}'; end if;
  if p_old is null or octet_length(p_old) > 72 or p.pass <> extensions.crypt(p_old, p.pass) then insert into game.tries (who, kind) values (game.visitor(), 'login'); return '{"error":"wrong"}'; end if;
  update game.players set pass = extensions.crypt(p_new, extensions.gen_salt('bf', 10)) where key = p.key;
  return '{"ok":true}';
end $$;

create function public.player_logout(p_token text) returns jsonb language sql security definer set search_path = '' as $$
  update game.players set session = null where session = game.hash(p_token); select '{"ok":true}'::jsonb $$;

revoke execute on all functions in schema game from public, anon, authenticated;
revoke execute on function public.player_signup(text, text), public.player_login(text, text), public.player_open(text, int), public.player_save(text, int, text, bigint, bigint, text), public.player_password(text, text, text), public.player_logout(text) from public, authenticated;
grant execute on function public.player_signup(text, text), public.player_login(text, text), public.player_open(text, int), public.player_save(text, int, text, bigint, bigint, text), public.player_password(text, text, text), public.player_logout(text) to anon;

-- For the owner, from the SQL editor only:
--   select game.give('nikos', 1000000);            coins for a player, collected within a minute or the next time they play
--   select game.new_password('nikos', 'abcdef');   when somebody forgot theirs; also logs them out everywhere
--   select game.start_over();                      everybody from zero, accounts stay
create function game.give(who text, n bigint) returns text language sql set search_path = '' as $$ update game.players set gift = gift + n where key = lower(who) returning name || ' gets ' || n $$;
create function game.new_password(who text, pw text) returns text language sql set search_path = '' as $$ update game.players set pass = extensions.crypt(pw, extensions.gen_salt('bf', 10)), session = null, fails = 0, locked_until = null where key = lower(who) returning name $$;
create function game.start_over() returns bigint language sql set search_path = '' as $$ with u as (update game.players set save = null, coins = 0, gift = 0, room = 60000, rev = rev + 1, mark = '', saved_at = now() where true returning 1) select count(*) from u $$;
revoke execute on function game.give(text, bigint), game.new_password(text, text), game.start_over() from public, anon, authenticated;
