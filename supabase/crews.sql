-- Crews (a club with a name, a logo and shared points) and swaps (a car goes to a friend). Runs after rooms.sql.
create table game.crews (
  id bigint generated always as identity primary key,
  key text not null unique,
  name text not null check (length(name) <= 16 and name ~ '^[A-Za-z0-9]( ?[A-Za-z0-9]){2,15}$'),
  logo text not null check (logo ~ '^[0-3]-[0-9]{1,2}-[0-9a-f]{6}-[0-9a-f]{6}$'),
  boss text references game.players (key) on delete set null,
  total bigint not null default 0,
  made_at timestamptz not null default now()
);
-- stays when somebody leaves, so that nobody collects a week's reward twice by changing crews
create table game.crewmates (
  key text primary key references game.players (key) on delete cascade,
  crew bigint references game.crews (id) on delete set null,
  week text not null default '',               -- the week that pts and got belong to
  pts bigint not null default 0,
  got smallint not null default 0,
  total bigint not null default 0,
  since timestamptz not null default now()
);
create index crewmates_crew on game.crewmates (crew);
-- a player who asked to join, or was invited (mine: the player asked)
create table game.crew_asks (
  crew bigint not null references game.crews (id) on delete cascade,
  key text not null references game.players (key) on delete cascade,
  mine boolean not null,
  at timestamptz not null default now(),
  primary key (crew, key)
);
create index crew_asks_key on game.crew_asks (key);
-- a car on its way. It is out of the first one's garage until the answer is there. state: 0 waiting, 1 yes, 2 no
create table game.deals (
  id bigint generated always as identity primary key,
  one text not null references game.players (key) on delete cascade,
  two text references game.players (key) on delete set null,
  car text not null, cfg jsonb not null,
  want text not null default '', back jsonb,
  coins bigint not null default 0 check (coins between 0 and 5000000),
  state smallint not null default 0,
  at timestamptz not null default now()
);
create index deals_one on game.deals (one);
create index deals_two on game.deals (two);
alter table game.crews enable row level security;
alter table game.crewmates enable row level security;
alter table game.crew_asks enable row level security;
alter table game.deals enable row level security;
revoke all on game.crews, game.crewmates, game.crew_asks, game.deals from public, anon, authenticated;

create function game.week() returns text language sql stable set search_path = '' as $$ select to_char(now() at time zone 'utc', 'IYYY"-"IW') $$;
-- the three goals of a week: points the crew needs, coins for everybody who helped. The same numbers are in crews.js
create function game.crew_goal(t int) returns bigint[] language sql immutable set search_path = '' as $$
  select case t when 1 then array[30000, 1000] when 2 then array[120000, 3000] when 3 then array[360000, 8000] end::bigint[] $$;
create function game.crew_pts(c bigint) returns bigint language sql stable set search_path = '' as $$
  select coalesce(sum(m.pts), 0)::bigint from game.crewmates m where m.crew = c and m.week = game.week() $$;
-- a crew without people goes, one without a boss gets the one who has been in it the longest
create function game.crew_fix(c bigint) returns void language plpgsql set search_path = '' as $$
declare k text;
begin
  select key into k from game.crewmates where crew = c order by since, key limit 1;
  if k is null then delete from game.crews where id = c; return; end if;
  update game.crews set boss = k where id = c and not exists (select 1 from game.crewmates m where m.crew = c and m.key = game.crews.boss);
end $$;
create function game.crew_in(k text, c bigint) returns void language plpgsql set search_path = '' as $$
begin
  insert into game.crewmates (key, crew, week) values (k, c, game.week())
    on conflict (key) do update set crew = c, since = now(), pts = 0, total = 0, got = case when game.crewmates.week = game.week() then game.crewmates.got else 0 end, week = game.week();
  delete from game.crew_asks where key = k;
end $$;
-- how many things about crews and swaps wait for this player
create function game.crew_news(me text) returns int language plpgsql stable set search_path = '' as $$
declare m game.crewmates; b text; n int := 0; g bigint[];
begin
  select * into m from game.crewmates where key = me;
  if m.crew is null then return (select count(*) from game.crew_asks where key = me and not mine); end if;
  select boss into b from game.crews where id = m.crew;
  if b = me then select count(*) into n from game.crew_asks where crew = m.crew and mine; end if;
  if m.week = game.week() and m.pts >= 1000 then g := game.crew_goal(m.got + 1); if g is not null and game.crew_pts(m.crew) >= g[1] then n := n + 1; end if; end if;
  return n;
end $$;

-- everything on the crew page
create function game.crew_view(me text) returns jsonb language plpgsql stable set search_path = '' as $$
declare m game.crewmates; c game.crews; w text := game.week(); r jsonb; a jsonb := '[]'; p bigint;
begin
  select * into m from game.crewmates where key = me;
  if m.crew is null then
    select coalesce(jsonb_agg(jsonb_build_object('n', k.name, 'l', k.logo, 'c', (select count(*) from game.crewmates x where x.crew = k.id)) order by q.at desc), '[]') into r
      from game.crew_asks q join game.crews k on k.id = q.crew where q.key = me and not q.mine;
    select coalesce(jsonb_agg(k.name order by q.at), '[]') into a from game.crew_asks q join game.crews k on k.id = q.crew where q.key = me and q.mine;
    return jsonb_build_object('ok', true, 'crew', null, 'invites', r, 'asked', a);
  end if;
  select * into c from game.crews where id = m.crew;
  p := game.crew_pts(c.id);
  select coalesce(jsonb_agg(jsonb_build_object('n', q.name, 'x', game.n(q.save -> 'xp'), 's', least(floor(game.n(q.save -> 'star')), 10), 'on', coalesce(q.seen_at > now() - interval '75 seconds', false),
      'p', case when x.week = w then x.pts else 0 end, 't', x.total, 'boss', q.key = c.boss, 'me', q.key = me) order by case when x.week = w then x.pts else 0 end desc, x.since), '[]') into r
    from game.crewmates x join game.players q on q.key = x.key where x.crew = c.id;
  if c.boss = me then
    select coalesce(jsonb_agg(jsonb_build_object('n', q.name, 'x', game.n(q.save -> 'xp')) order by k.at), '[]') into a from game.crew_asks k join game.players q on q.key = k.key where k.crew = c.id and k.mine;
  end if;
  return jsonb_build_object('ok', true, 'crew', jsonb_build_object('n', c.name, 'l', c.logo, 'boss', c.boss = me, 'p', p, 't', c.total, 'got', case when m.week = w then m.got else 0 end,
    'place', case when p > 0 then (select 1 + count(*) from (select sum(z.pts) s from game.crewmates z where z.week = w and z.crew is not null group by z.crew) y where y.s > p) end, 'mates', r), 'asks', a);
end $$;

-- p_do: nothing (just look), make, logo, ask, yes, no (an answer to an invite, or takes a question back), invite, in, out (somebody else), boss, leave, collect
create function public.player_crew(p_token text, p_do text, p_a text, p_b text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text; m game.crewmates; c game.crews; o text; g bigint[];
begin
  select key into me from game.players where session = game.hash(p_token) for update;
  if me is null then return '{"error":"session"}'; end if;
  if coalesce(p_do, '') = '' then return game.crew_view(me); end if;
  if game.busy('crew', 90) then return '{"error":"wait"}'; end if;
  insert into game.tries (who, kind) values (game.visitor(), 'crew');
  select * into m from game.crewmates where key = me;
  if p_do in ('make', 'ask', 'yes', 'no') then
    if m.crew is not null then return '{"error":"in"}'; end if;
    if p_do = 'make' then
      if p_a is null or length(p_a) > 16 or p_a !~ '^[A-Za-z0-9]( ?[A-Za-z0-9]){2,15}$' then return '{"error":"name"}'; end if;
      if p_b is null or p_b !~ '^[0-3]-[0-9]{1,2}-[0-9a-f]{6}-[0-9a-f]{6}$' then return '{"error":"bad"}'; end if;
      if (select coins from game.players where key = me) < 5000 then return '{"error":"poor"}'; end if;
      insert into game.crews (key, name, logo, boss) values (lower(p_a), p_a, p_b, me) on conflict (key) do nothing returning * into c;
      if c.id is null then return '{"error":"taken"}'; end if;
      perform game.crew_in(me, c.id);
      return game.crew_view(me);
    end if;
    select * into c from game.crews where key = lower(coalesce(p_a, '')) for update;
    if c.id is null then return '{"error":"nobody"}'; end if;
    if p_do = 'no' then delete from game.crew_asks where crew = c.id and key = me; return game.crew_view(me); end if;
    if p_do = 'yes' or exists (select 1 from game.crew_asks where crew = c.id and key = me and not mine) then
      if not exists (select 1 from game.crew_asks where crew = c.id and key = me and not mine) then return '{"error":"nobody"}'; end if;
      if (select count(*) from game.crewmates where crew = c.id) >= 20 then return '{"error":"full"}'; end if;
      perform game.crew_in(me, c.id);
    else
      if (select count(*) from game.crew_asks where key = me and mine) >= 5 or (select count(*) from game.crew_asks where crew = c.id and mine) >= 40 then return '{"error":"many"}'; end if;
      insert into game.crew_asks (crew, key, mine) values (c.id, me, true) on conflict do nothing;
    end if;
    return game.crew_view(me);
  end if;

  if m.crew is null then return '{"error":"out"}'; end if;
  select * into c from game.crews where id = m.crew for update;
  if p_do = 'leave' then
    update game.crewmates set crew = null, pts = 0, total = 0 where key = me;
    perform game.crew_fix(c.id);
  elsif p_do = 'collect' then
    if m.week <> game.week() or m.pts < 1000 then return '{"error":"early"}'; end if;
    g := game.crew_goal(m.got + 1);
    if g is null or game.crew_pts(c.id) < g[1] then return '{"error":"early"}'; end if;
    update game.crewmates set got = got + 1 where key = me;
    update game.players set gift = gift + g[2] where key = me;
  elsif p_do = 'invite' then
    o := lower(coalesce(p_a, ''));
    if not game.are_friends(me, o) then return '{"error":"nobody"}'; end if;
    if exists (select 1 from game.crewmates where key = o and crew is not null) then return '{"error":"taken"}'; end if;
    insert into game.crew_asks (crew, key, mine) values (c.id, o, false) on conflict (crew, key) do nothing;
  elsif c.boss is distinct from me then return '{"error":"boss"}';
  elsif p_do = 'logo' then
    if p_b is null or p_b !~ '^[0-3]-[0-9]{1,2}-[0-9a-f]{6}-[0-9a-f]{6}$' then return '{"error":"bad"}'; end if;
    update game.crews set logo = p_b where id = c.id;
  else
    o := lower(coalesce(p_a, ''));
    if o = me then return '{"error":"bad"}'; end if;
    if p_do = 'in' then
      if not exists (select 1 from game.crew_asks where crew = c.id and key = o and mine) then return '{"error":"nobody"}'; end if;
      if (select count(*) from game.crewmates where crew = c.id) >= 20 then return '{"error":"full"}'; end if;
      if exists (select 1 from game.crewmates where key = o and crew is not null) then delete from game.crew_asks where crew = c.id and key = o; return '{"error":"taken"}'; end if;
      perform game.crew_in(o, c.id);
    elsif p_do = 'out' then
      delete from game.crew_asks where crew = c.id and key = o;
      update game.crewmates set crew = null, pts = 0, total = 0 where key = o and crew = c.id;
    elsif p_do = 'boss' then
      if not exists (select 1 from game.crewmates where key = o and crew = c.id) then return '{"error":"nobody"}'; end if;
      update game.crews set boss = o where id = c.id;
    else return '{"error":"bad"}'; end if;
  end if;
  return game.crew_view(me);
end $$;

-- the crews with the most points this week, or those whose name starts with something
create function public.player_crews(p_token text, p_find text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me text; r jsonb; f text := lower(regexp_replace(coalesce(p_find, ''), '[^A-Za-z0-9 ]', '', 'g')); w text := game.week();
begin
  select key into me from game.players where session = game.hash(p_token);
  if me is null then return '{"error":"session"}'; end if;
  with s as (
    select c.name, c.key, c.logo, c.total, count(m.key) as n, coalesce(sum(m.pts) filter (where m.week = w), 0)::bigint as p, bool_or(m.key = me) as mine
      from game.crews c left join game.crewmates m on m.crew = c.id group by c.id
  ), o as (select *, rank() over (order by p desc, total desc) as place from s)
  select coalesce(jsonb_agg(jsonb_build_object('n', q.name, 'l', q.logo, 'c', q.n, 'v', q.p, 't', q.total, 'p', q.place, 'me', coalesce(q.mine, false)) order by q.place, q.name), '[]') into r
    from (select * from o where (f = '' or left(key, length(f)) = f) or mine order by place, name limit 40) q;
  return jsonb_build_object('ok', true, 'rows', r);
end $$;

-- ---------- swaps ----------
-- what a friend has in the garage
create function public.player_garage(p_token text, p_name text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me text; p game.players;
begin
  select key into me from game.players where session = game.hash(p_token);
  if me is null then return '{"error":"session"}'; end if;
  select * into p from game.players where key = lower(coalesce(p_name, ''));
  if p.key is null or not game.are_friends(me, p.key) then return '{"error":"nobody"}'; end if;
  return jsonb_build_object('ok', true, 'x', game.n(p.save -> 'xp'), 'own', case when jsonb_typeof(p.save -> 'own') = 'object' then p.save -> 'own' else '{}'::jsonb end);
end $$;

create function public.player_deals(p_token text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me text; a jsonb; b jsonb;
begin
  select key into me from game.players where session = game.hash(p_token);
  if me is null then return '{"error":"session"}'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'n', coalesce(p.name, ''), 'car', d.car, 'cfg', d.cfg, 'want', d.want, 'back', d.back, 'coins', d.coins, 'state', d.state) order by d.at desc), '[]') into a
    from game.deals d left join game.players p on p.key = d.two where d.one = me;
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'n', p.name, 'car', d.car, 'cfg', d.cfg, 'want', d.want, 'coins', d.coins) order by d.at desc), '[]') into b
    from game.deals d join game.players p on p.key = d.one where d.two = me and d.state = 0;
  return jsonb_build_object('ok', true, 'mine', a, 'forme', b);
end $$;

-- takes the car out of the garage online and keeps it until there is an answer. The phone does the same when this comes back
create function public.player_offer(p_token text, p_rev int, p_name text, p_car text, p_want text, p_coins bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p game.players; o text := lower(coalesce(p_name, '')); i bigint;
begin
  select * into p from game.players where session = game.hash(p_token) for update;
  if p.key is null then return '{"error":"session"}'; end if;
  if p.rev is distinct from p_rev then return jsonb_build_object('error', 'stale', 'rev', p.rev, 'mark', p.mark); end if;
  if p_car is null or p_car !~ '^[a-z0-9]{2,12}$' or p_car in ('pip', 'aphelion') or coalesce(p_want, '') !~ '^[a-z0-9]{0,12}$' or p_want in ('pip', 'aphelion', p_car) or coalesce(p_coins, 0) not between 0 and 5000000 or p_want <> '' and p_coins > 0 then return '{"error":"bad"}'; end if;
  if not game.are_friends(p.key, o) then return '{"error":"nobody"}'; end if;
  if jsonb_typeof(p.save #> array['own', p_car]) is distinct from 'object' then return '{"error":"gone"}'; end if;
  if (select count(*) from game.deals where one = p.key) >= 3 or (select count(*) from game.deals where two = o and state = 0) >= 12 then return '{"error":"many"}'; end if;
  insert into game.deals (one, two, car, cfg, want, coins) values (p.key, o, p_car, p.save #> array['own', p_car], coalesce(p_want, ''), coalesce(p_coins, 0)) returning id into i;
  update game.players set rev = rev + 1, mark = '', save = jsonb_set(save #- array['own', p_car], '{cur}', case when save ->> 'cur' = p_car then '"pip"'::jsonb else coalesce(save -> 'cur', '"pip"'::jsonb) end) where key = p.key returning * into p;
  return jsonb_build_object('ok', true, 'rev', p.rev, 'id', i);
end $$;

-- p_do: yes and no by the one it was offered to; back (the car returns) and take (what was given for it) by the one who offered
create function public.player_deal(p_token text, p_rev int, p_id bigint, p_do text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p game.players; d game.deals; j jsonb; add_car text; add_cfg jsonb; had boolean; n bigint := 0;
begin
  select * into p from game.players where session = game.hash(p_token) for update;
  if p.key is null then return '{"error":"session"}'; end if;
  select * into d from game.deals where id = p_id for update;
  if d.id is null then return '{"error":"gone"}'; end if;
  if p_do = 'no' then
    if d.two is distinct from p.key or d.state <> 0 then return '{"error":"gone"}'; end if;
    update game.deals set state = 2 where id = d.id;
    return jsonb_build_object('ok', true, 'rev', p.rev);
  end if;
  if p.rev is distinct from p_rev then return jsonb_build_object('error', 'stale', 'rev', p.rev, 'mark', p.mark); end if;
  j := coalesce(p.save, '{}'); if jsonb_typeof(j -> 'own') is distinct from 'object' then return '{"error":"bad"}'; end if;
  if p_do = 'yes' then
    if d.two is distinct from p.key or d.state <> 0 or not game.are_friends(d.one, d.two) then return '{"error":"gone"}'; end if;
    if j -> 'own' ? d.car then return '{"error":"have"}'; end if;
    if p.coins < d.coins then return '{"error":"poor"}'; end if;
    if d.want <> '' then
      if jsonb_typeof(j #> array['own', d.want]) is distinct from 'object' then return '{"error":"without"}'; end if;
      update game.deals set back = j #> array['own', d.want] where id = d.id;
      if j ->> 'cur' = d.want then j := jsonb_set(j, '{cur}', '"pip"'); end if;
      j := j #- array['own', d.want];
    end if;
    update game.deals set state = 1, at = now() where id = d.id;
    add_car := d.car; add_cfg := d.cfg; n := -d.coins;
  elsif p_do = 'back' then
    if d.one <> p.key or d.state = 1 then return '{"error":"gone"}'; end if;
    delete from game.deals where id = d.id; add_car := d.car; add_cfg := d.cfg;
  elsif p_do = 'take' then
    if d.one <> p.key or d.state <> 1 then return '{"error":"gone"}'; end if;
    delete from game.deals where id = d.id; n := d.coins;
    if d.want <> '' then add_car := d.want; add_cfg := d.back; end if;
  else return '{"error":"bad"}'; end if;
  had := add_car is not null and j -> 'own' ? add_car;
  if add_car is not null and not had then j := jsonb_set(j, array['own', add_car], add_cfg); end if;
  update game.players set rev = rev + 1, mark = '', coins = coins + n, save = j where key = p.key returning * into p;
  return jsonb_build_object('ok', true, 'rev', p.rev, 'coins', n, 'car', add_car, 'cfg', add_cfg, 'had', had, 'gave', case when p_do = 'yes' then d.want else '' end);
end $$;

-- ---------- changed since accounts.sql and friends.sql ----------
-- saving also gives the crew its points: the experience somebody won since the last save, never more than somebody can win in that time
create or replace function public.player_save(p_token text, p_rev int, p_mark text, p_coins bigint, p_gift bigint, p_save text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p game.players; j jsonb; g bigint; r bigint; c bigint; x bigint; k bigint;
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
  x := floor(least(greatest(0, game.n(j -> 'xp') - game.n(p.save -> 'xp')), 2000 + extract(epoch from now() - p.saved_at) * 60, 50000));
  if x > 0 then
    update game.crewmates set pts = case when week = game.week() then pts else 0 end + x, got = case when week = game.week() then got else 0 end, week = game.week(), total = total + x where key = p.key and crew is not null returning crew into k;
    if k is not null then update game.crews set total = total + x where id = k; end if;
  end if;
  update game.players set rev = rev + 1, mark = left(coalesce(p_mark, ''), 40), coins = c, gift = gift - g, room = r - greatest(0, c - p.coins - g), save = j, saved_at = now() where key = p.key returning * into p;
  return jsonb_build_object('ok', true, 'rev', p.rev, 'coins', p.coins);
end $$;

-- the news about friends also says which crew you are in, and how much waits on the crew and swap pages
alter function public.player_friends(text, text) rename to friends_before;
alter function public.friends_before(text, text) set schema game;
create function public.player_friends(p_token text, p_room text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb := game.friends_before(p_token, p_room); me text;
begin
  if r ->> 'ok' is distinct from 'true' then return r; end if;
  select key into me from game.players where session = game.hash(p_token);
  return r || jsonb_build_object('crew', (select jsonb_build_object('n', c.name, 'l', c.logo) from game.crewmates m join game.crews c on c.id = m.crew where m.key = me),
    'crewnews', game.crew_news(me), 'deals', (select count(*) from game.deals d where d.two = me and d.state = 0 or d.one = me and d.state > 0));
end $$;

create or replace function game.start_over() returns bigint language sql set search_path = '' as $$
  delete from game.deals where true; delete from game.ghosts where true;
  update game.crewmates set pts = 0, total = 0, got = 0 where true; update game.crews set total = 0 where true;
  with u as (update game.players set save = null, coins = 0, gift = 0, room = 60000, rev = rev + 1, mark = '', saved_at = now() where true returning 1) select count(*) from u $$;

revoke execute on all functions in schema game from public, anon, authenticated;
revoke execute on function public.player_crew(text, text, text, text), public.player_crews(text, text), public.player_garage(text, text), public.player_deals(text), public.player_offer(text, int, text, text, text, bigint), public.player_deal(text, int, bigint, text), public.player_friends(text, text) from public, authenticated;
grant execute on function public.player_crew(text, text, text, text), public.player_crews(text, text), public.player_garage(text, text), public.player_deals(text), public.player_offer(text, int, text, text, text, bigint), public.player_deal(text, int, bigint, text), public.player_friends(text, text) to anon;
