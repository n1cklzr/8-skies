-- Leaderboard, friends, who is online, and invites. Runs after accounts.sql. As there, the web can only call the player_ functions.
alter table game.players add column seen_at timestamptz, add column at_room text not null default '';

-- one asked two; ok turns true when two says yes
create table game.friends (
  one text not null references game.players (key) on delete cascade,
  two text not null references game.players (key) on delete cascade,
  ok boolean not null default false,
  at timestamptz not null default now(),
  primary key (one, two), check (one <> two)
);
create unique index friends_pair on game.friends (least(one, two), greatest(one, two));
create index friends_two on game.friends (two);
create table game.invites (
  one text not null references game.players (key) on delete cascade,
  two text not null references game.players (key) on delete cascade,
  code text not null check (code ~ '^[A-Z]{4}$'),
  at timestamptz not null default now(),
  primary key (one, two)
);
create index invites_two on game.invites (two);
alter table game.friends enable row level security;
alter table game.invites enable row level security;
revoke all on game.friends, game.invites from public, anon, authenticated;

-- a number out of somebody's save, whatever they put there
create function game.n(j jsonb) returns numeric language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(j) = 'number' then greatest(0, least((j #>> '{}')::numeric, 1000000000000)) else 0 end $$;
create function game.are_friends(a text, b text) returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from game.friends f where f.ok and (f.one = a and f.two = b or f.one = b and f.two = a)) $$;

-- the best fifty, of everybody or of your friends, and your own place
create function public.player_board(p_token text, p_kind text, p_day text, p_mine boolean) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me text; r jsonb;
begin
  select key into me from game.players where session = game.hash(p_token);
  if me is null then return '{"error":"session"}'; end if;
  if p_kind is null or p_kind not in ('best', 'trial', 'twoway', 'today', 'week', 'drift', 'jump', 'level') then return '{"error":"bad"}'; end if;
  with s as (
    select p.key, p.name, p.save -> 'cur' as car, game.n(p.save -> 'xp') as xp, game.n(p.save -> 'eco') as eco, least(floor(game.n(p.save -> 'star')), 10) as star,
      case p_kind when 'best' then game.n(p.save -> 'best') when 'trial' then game.n(p.save #> '{rec,trial}') when 'twoway' then game.n(p.save #> '{rec,twoway}')
        when 'drift' then game.n(p.save #> '{rec,drift}') when 'jump' then game.n(p.save #> '{rec,jump}') when 'level' then game.n(p.save -> 'xp')
        when 'today' then case when p.save #>> '{dl,day}' = p_day then game.n(p.save #> '{dl,best}') else 0 end
        when 'week' then case when p.save #>> '{wk,id}' = p_day then game.n(p.save #> '{wk,best}') else 0 end end as v
    from game.players p where p.save is not null and (not coalesce(p_mine, false) or p.key = me or game.are_friends(me, p.key))
  ), o as (
    select *, rank() over (order by case when p_kind = 'level' then eco else 0 end desc, case when p_kind = 'level' then star else 0 end desc, v desc) as place from s where v > 0 or (p_kind = 'level' and star > 0)
  )
  select coalesce(jsonb_agg(jsonb_build_object('n', name, 'v', v, 'c', case when jsonb_typeof(car) = 'string' then left(car #>> '{}', 12) else '' end, 'x', xp, 's', star, 'p', place, 'me', key = me) order by place, name), '[]') into r
    from o where place <= 50 or key = me;
  return jsonb_build_object('ok', true, 'rows', r);
end $$;

-- called now and then while the game is open: says you are here and in which room, and brings back everything about your friends
create function public.player_friends(p_token text, p_room text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text; f jsonb; a jsonb; s jsonb; i jsonb;
begin
  update game.players set seen_at = now(), at_room = case when p_room ~ '^[A-Z]{4}$' then p_room else '' end where session = game.hash(p_token) returning key into me;
  if me is null then return '{"error":"session"}'; end if;
  delete from game.invites where two = me and at < now() - interval '3 minutes';
  select coalesce(jsonb_agg(jsonb_build_object('n', p.name, 'on', p.seen_at > now() - interval '75 seconds', 'room', case when p.seen_at > now() - interval '75 seconds' then p.at_room else '' end,
      'c', case when jsonb_typeof(p.save -> 'cur') = 'string' then left(p.save ->> 'cur', 12) else 'pip' end, 'x', game.n(p.save -> 'xp'),
      'k', case when jsonb_typeof(p.save -> 'cams') = 'object' and length(p.save ->> 'cams') < 900 then p.save -> 'cams' end) order by p.seen_at desc nulls last), '[]') into f
    from game.friends k join game.players p on p.key = case when k.one = me then k.two else k.one end where k.ok and me in (k.one, k.two);
  select coalesce(jsonb_agg(p.name order by k.at), '[]') into a from game.friends k join game.players p on p.key = k.one where k.two = me and not k.ok;
  select coalesce(jsonb_agg(p.name order by k.at), '[]') into s from game.friends k join game.players p on p.key = k.two where k.one = me and not k.ok;
  select coalesce(jsonb_agg(jsonb_build_object('n', p.name, 'code', v.code) order by v.at desc), '[]') into i
    from game.invites v join game.players p on p.key = v.one where v.two = me and game.are_friends(me, v.one) and p.seen_at > now() - interval '75 seconds';
  return jsonb_build_object('ok', true, 'friends', f, 'asks', a, 'sent', s, 'invites', i);
end $$;

-- p_do: ask (also says yes when the other one asked first), yes, no (also takes back a question or ends a friendship)
create function public.player_friend(p_token text, p_name text, p_do text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text; o text;
begin
  select key into me from game.players where session = game.hash(p_token) for update;
  if me is null then return '{"error":"session"}'; end if;
  if game.busy('friend', 60) then return '{"error":"wait"}'; end if;
  select key into o from game.players where key = lower(coalesce(p_name, ''));
  if o is null then insert into game.tries (who, kind) values (game.visitor(), 'friend'); return '{"error":"nobody"}'; end if;
  if o = me then return '{"error":"self"}'; end if;
  if p_do = 'no' then
    delete from game.friends where one = me and two = o or one = o and two = me;
    delete from game.invites where one = me and two = o or one = o and two = me;
  elsif p_do in ('ask', 'yes') then
    update game.friends set ok = true where one = o and two = me;
    if not found then
      if p_do = 'yes' then return '{"error":"nobody"}'; end if;
      if (select count(*) from game.friends where me in (one, two)) >= 60 or (select count(*) from game.friends where two = o and not ok) >= 60 then return '{"error":"many"}'; end if;
      insert into game.tries (who, kind) values (game.visitor(), 'friend');
      insert into game.friends (one, two) values (me, o) on conflict do nothing;
    end if;
  else return '{"error":"bad"}'; end if;
  return '{"ok":true}';
end $$;

create function public.player_invite(p_token text, p_name text, p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text; o text := lower(coalesce(p_name, ''));
begin
  update game.players set seen_at = now(), at_room = p_code where session = game.hash(p_token) and p_code ~ '^[A-Z]{4}$' returning key into me;
  if me is null then return '{"error":"session"}'; end if;
  if not game.are_friends(me, o) then return '{"error":"nobody"}'; end if;
  insert into game.invites (one, two, code) values (me, o, p_code) on conflict (one, two) do update set code = excluded.code, at = now();
  return '{"ok":true}';
end $$;

revoke execute on all functions in schema game from public, anon, authenticated;
revoke execute on function public.player_board(text, text, text, boolean), public.player_friends(text, text), public.player_friend(text, text, text), public.player_invite(text, text, text) from public, authenticated;
grant execute on function public.player_board(text, text, text, boolean), public.player_friends(text, text), public.player_friend(text, text, text), public.player_invite(text, text, text) to anon;
