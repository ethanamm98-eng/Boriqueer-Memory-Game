-- Boricuir Memory: progression, challenges, reconnect recovery and rematches.
-- Run once in Supabase Dashboard > SQL Editor after schema.sql.

alter table public.game_rooms add column if not exists rematch_round integer not null default 0;
alter table public.room_players add column if not exists rematch_ready boolean not null default false;
alter table public.leaderboard_entries add column if not exists rematch_round integer not null default 0;
alter table public.leaderboard_entries add column if not exists won boolean not null default false;

alter table public.leaderboard_entries drop constraint if exists leaderboard_entries_room_id_user_id_key;
create unique index if not exists leaderboard_room_round_user_idx on public.leaderboard_entries(room_id, rematch_round, user_id) where room_id is not null;

create or replace function public.get_active_game_room()
returns uuid language sql stable security definer set search_path = public as $$
  select gr.id from public.game_rooms gr join public.room_players rp on rp.room_id = gr.id
  where rp.user_id = auth.uid() and gr.status in ('waiting','playing') order by gr.updated_at desc limit 1;
$$;

create or replace function public.reconnect_game_room(p_room_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists(select 1 from public.room_players where room_id = p_room_id and user_id = auth.uid());
$$;

create or replace function public.join_game_room(p_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_room public.game_rooms%rowtype; v_count integer; v_seat integer;
begin
  if auth.uid() is null then raise exception 'You must be signed in.'; end if;
  select * into v_room from public.game_rooms where code = upper(trim(p_code)) for update;
  if not found then raise exception 'Room not found.'; end if;
  if exists(select 1 from public.room_players where room_id = v_room.id and user_id = auth.uid()) then return v_room.id; end if;
  if v_room.status <> 'waiting' then raise exception 'This game has already started.'; end if;
  select count(*) into v_count from public.room_players where room_id = v_room.id;
  if v_count >= v_room.max_players then raise exception 'This room is full.'; end if;
  select candidate into v_seat from generate_series(0, v_room.max_players - 1) seats(candidate)
  where not exists(select 1 from public.room_players where room_id = v_room.id and seat_index = candidate) order by candidate limit 1;
  insert into public.room_players(room_id, user_id, seat_index) values(v_room.id, auth.uid(), v_seat);
  insert into public.room_events(room_id, user_id, event_type, message) values(v_room.id, auth.uid(), 'joined', public.player_name(auth.uid()) || ' joined the room.');
  return v_room.id;
end;
$$;

create or replace function public.request_room_rematch(p_room_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_room public.game_rooms%rowtype; v_selected integer[]; v_deck integer[]; v_players integer; v_votes integer;
begin
  select * into v_room from public.game_rooms where id = p_room_id for update;
  if not found or v_room.status <> 'finished' then raise exception 'The match is not finished.'; end if;
  if not public.is_room_member(p_room_id) then raise exception 'You are not in this room.'; end if;
  update public.room_players set rematch_ready = true where room_id = p_room_id and user_id = auth.uid();
  select count(*), count(*) filter(where rematch_ready) into v_players, v_votes from public.room_players where room_id = p_room_id;
  if v_players < 2 or v_votes < v_players then return; end if;
  select array_agg(card_id) into v_selected from (
    select card_id from generate_series(1,75) cards(card_id)
    where ('general' = any(v_room.categories) and card_id between 1 and 28)
       or ('puerto-rico' = any(v_room.categories) and card_id between 29 and 49)
       or ('sexual-health' = any(v_room.categories) and card_id between 50 and 62)
       or ('identities' = any(v_room.categories) and card_id between 63 and 75)
    order by random()
  ) selected;
  select array_agg(card_id) into v_deck from (select card_id from unnest(v_selected || v_selected) cards(card_id) order by random()) shuffled;
  update public.room_players set score = 0, streak = 0, rematch_ready = false, is_ready = (user_id = v_room.host_id) where room_id = p_room_id;
  update public.game_rooms set status = 'waiting', deck = v_deck, flipped_indices = '{}', matched_pair_ids = '{}', current_player_index = 0,
    moves = 0, lives = 7, started_at = null, finished_at = null, last_flip_was_match = null, turn_state = 'ready', winner_ids = '{}', rematch_round = rematch_round + 1
  where id = p_room_id;
  insert into public.room_events(room_id, event_type, message, payload)
  values(p_room_id, 'system', 'Rematch ready! Confirm when everyone is ready.', jsonb_build_object('round', v_room.rematch_round + 1));
end;
$$;

create or replace function public.capture_online_leaderboard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.status <> 'finished' and new.status = 'finished' then
    insert into public.leaderboard_entries(user_id, mode, score, pairs, moves, duration_seconds, game_type, room_id, rematch_round, won)
    select rp.user_id, new.mode, rp.score, cardinality(new.matched_pair_ids), new.moves,
      greatest(0, extract(epoch from (coalesce(new.finished_at, now()) - coalesce(new.started_at, new.created_at)))::integer), 'online', new.id, new.rematch_round, rp.user_id = any(new.winner_ids)
    from public.room_players rp where rp.room_id = new.id on conflict do nothing;
  end if;
  return new;
end;
$$;

create or replace function public.record_local_leaderboard(p_mode text, p_score integer, p_pairs integer, p_moves integer, p_duration_seconds integer, p_won boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'You must be signed in.'; end if;
  if p_mode not in ('classic','clock','rush','streak','last-chance') then raise exception 'Invalid game mode.'; end if;
  insert into public.leaderboard_entries(user_id, mode, score, pairs, moves, duration_seconds, game_type, won)
  values(auth.uid(), p_mode, greatest(p_score,0), least(greatest(p_pairs,0),80), greatest(p_moves,0), greatest(p_duration_seconds,0), 'local', coalesce(p_won,false));
end;
$$;

create or replace function public.leave_game_room(p_room_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_room public.game_rooms%rowtype; v_next_host uuid; v_remaining integer; v_next_seat integer;
begin
  select * into v_room from public.game_rooms where id = p_room_id for update;
  if not public.is_room_member(p_room_id) then return; end if;
  delete from public.room_players where room_id = p_room_id and user_id = auth.uid();
  select count(*) into v_remaining from public.room_players where room_id = p_room_id;
  if v_remaining = 0 then delete from public.game_rooms where id = p_room_id; return; end if;
  if v_room.host_id = auth.uid() then
    select user_id into v_next_host from public.room_players where room_id = p_room_id order by seat_index limit 1;
    update public.game_rooms set host_id = v_next_host where id = p_room_id;
  end if;
  if v_room.status = 'playing' then
    if v_remaining < 2 then perform public.finish_room(p_room_id);
    elsif not exists(select 1 from public.room_players where room_id = p_room_id and seat_index = v_room.current_player_index) then
      select min(seat_index) into v_next_seat from public.room_players where room_id = p_room_id;
      update public.game_rooms set current_player_index = v_next_seat, flipped_indices = '{}', turn_state = 'ready', last_flip_was_match = null where id = p_room_id;
    end if;
  end if;
  insert into public.room_events(room_id, user_id, event_type, message) values(p_room_id, auth.uid(), 'left', public.player_name(auth.uid()) || ' left the room.');
end;
$$;

create or replace function public.get_player_progression()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_games integer; v_wins integer; v_pairs integer; v_best integer; v_modes integer;
  v_daily_games integer; v_daily_wins integer; v_daily_pairs integer;
  v_week_games integer; v_week_pairs integer; v_week_modes integer;
  v_xp integer; v_level integer; v_next integer;
begin
  if auth.uid() is null then raise exception 'You must be signed in.'; end if;
  select coalesce(p.games_played,0), coalesce(p.games_won,0) into v_games, v_wins from public.profiles p where p.id = auth.uid();
  select coalesce(sum(pairs),0)::integer, coalesce(max(score),0)::integer, count(distinct mode)::integer into v_pairs, v_best, v_modes from public.leaderboard_entries where user_id = auth.uid();
  select count(*)::integer, count(*) filter(where won)::integer, coalesce(sum(pairs),0)::integer into v_daily_games, v_daily_wins, v_daily_pairs
    from public.leaderboard_entries where user_id = auth.uid()
      and created_at >= (date_trunc('day', now() at time zone 'America/Puerto_Rico') at time zone 'America/Puerto_Rico');
  select count(*)::integer, coalesce(sum(pairs),0)::integer, count(distinct mode)::integer into v_week_games, v_week_pairs, v_week_modes
    from public.leaderboard_entries where user_id = auth.uid()
      and created_at >= (date_trunc('week', now() at time zone 'America/Puerto_Rico') at time zone 'America/Puerto_Rico');
  v_xp := v_games * 20 + v_wins * 50 + v_pairs * 2;
  v_level := floor(sqrt(v_xp::numeric / 100))::integer + 1;
  v_next := v_level * v_level * 100;
  return jsonb_build_object(
    'level',v_level,'xp',v_xp,'next_level_xp',v_next,'total_games',v_games,'total_wins',v_wins,'total_pairs',v_pairs,'best_score',v_best,
    'win_rate',case when v_games > 0 then round(v_wins::numeric / v_games * 100)::integer else 0 end,
    'achievements',jsonb_build_array(
      jsonb_build_object('id','first-game','name_en','First Match','name_es','Primera partida','unlocked',v_games>=1),
      jsonb_build_object('id','ten-games','name_en','Memory Regular','name_es','Habitual de memoria','unlocked',v_games>=10),
      jsonb_build_object('id','first-win','name_en','First Victory','name_es','Primera victoria','unlocked',v_wins>=1),
      jsonb_build_object('id','hundred-pairs','name_en','Pair Collector','name_es','Coleccionista de pares','unlocked',v_pairs>=100),
      jsonb_build_object('id','all-modes','name_en','Mode Explorer','name_es','Exploradore de modos','unlocked',v_modes>=5)),
    'daily',jsonb_build_array(
      jsonb_build_object('id','daily-play','title_en','Warm Up','title_es','Calentamiento','description_en','Finish one game today.','description_es','Termina una partida hoy.','target',1,'progress',v_daily_games,'completed',v_daily_games>=1),
      jsonb_build_object('id','daily-pairs','title_en','Pair Hunt','title_es','Caza de pares','description_en','Find 10 pairs today.','description_es','Encuentra 10 pares hoy.','target',10,'progress',v_daily_pairs,'completed',v_daily_pairs>=10),
      jsonb_build_object('id','daily-win','title_en','Daily Victory','title_es','Victoria diaria','description_en','Record a win today.','description_es','Logra una victoria hoy.','target',1,'progress',least(v_daily_wins,1),'completed',v_daily_wins>=1)),
    'weekly',jsonb_build_array(
      jsonb_build_object('id','weekly-games','title_en','Game Night','title_es','Noche de juego','description_en','Finish 5 games this week.','description_es','Termina 5 partidas esta semana.','target',5,'progress',v_week_games,'completed',v_week_games>=5),
      jsonb_build_object('id','weekly-pairs','title_en','Memory Marathon','title_es','Maratón de memoria','description_en','Find 50 pairs this week.','description_es','Encuentra 50 pares esta semana.','target',50,'progress',v_week_pairs,'completed',v_week_pairs>=50),
      jsonb_build_object('id','weekly-modes','title_en','Try Something New','title_es','Prueba algo nuevo','description_en','Play 3 different modes.','description_es','Juega 3 modos diferentes.','target',3,'progress',v_week_modes,'completed',v_week_modes>=3)));
end;
$$;

revoke all on function public.get_active_game_room(), public.reconnect_game_room(uuid), public.request_room_rematch(uuid), public.get_player_progression() from public, anon;
grant execute on function public.get_active_game_room(), public.reconnect_game_room(uuid), public.request_room_rematch(uuid), public.get_player_progression() to authenticated;
grant execute on function public.join_game_room(text), public.leave_game_room(uuid) to authenticated;
revoke all on function public.record_local_leaderboard(text, integer, integer, integer, integer, boolean) from public, anon;
grant execute on function public.record_local_leaderboard(text, integer, integer, integer, integer, boolean) to authenticated;
