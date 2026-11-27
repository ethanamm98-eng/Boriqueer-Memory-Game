-- Run once in Supabase Dashboard > SQL Editor.
-- Adds synchronized board adjustment and size-aware preview timing to Memory Rush.

alter table public.game_rooms add column if not exists rush_preview_started_at timestamptz;
alter table public.room_players add column if not exists rush_board_ready boolean not null default false;

create or replace function public.set_rush_board_ready(p_room_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_room public.game_rooms%rowtype;
begin
  select * into v_room from public.game_rooms where id = p_room_id for update;
  if not found or v_room.status <> 'playing' or v_room.mode <> 'rush' then raise exception 'Memory Rush setup is not active.'; end if;
  if not public.is_room_member(p_room_id) then raise exception 'You are not in this room.'; end if;

  update public.room_players set rush_board_ready = true
  where room_id = p_room_id and user_id = auth.uid();

  if not exists(select 1 from public.room_players where room_id = p_room_id and not rush_board_ready) then
    update public.game_rooms set rush_preview_started_at = coalesce(rush_preview_started_at, now()) where id = p_room_id;
  end if;
end;
$$;

create or replace function public.reset_rush_setup_for_rematch()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.status = 'finished' and new.status = 'waiting' then
    new.rush_preview_started_at := null;
    update public.room_players set rush_board_ready = false where room_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists reset_rush_setup_on_rematch on public.game_rooms;
create trigger reset_rush_setup_on_rematch
before update of status on public.game_rooms
for each row execute function public.reset_rush_setup_for_rematch();

create or replace function public.flip_game_card(p_room_id uuid, p_card_index integer)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_room public.game_rooms%rowtype;
  v_player public.room_players%rowtype;
  v_first_match integer;
  v_second_match integer;
  v_next_streak integer;
  v_points integer;
  v_rush_seconds integer;
begin
  select * into v_room from public.game_rooms where id = p_room_id for update;
  if not found then raise exception 'This game does not exist.'; end if;
  select * into v_player from public.room_players where room_id = p_room_id and user_id = auth.uid();
  if not found then raise exception 'You are not in this room.'; end if;
  if v_room.status = 'finished' then return; end if;
  if v_room.status <> 'playing' then raise exception 'This game is not active.'; end if;
  if v_player.seat_index <> v_room.current_player_index then raise exception 'It is not your turn.'; end if;
  if p_card_index < 0 or p_card_index >= cardinality(v_room.deck) then raise exception 'Invalid card.'; end if;
  if p_card_index = any(v_room.flipped_indices) then return; end if;
  if v_room.turn_state <> 'ready' then return; end if;

  if v_room.mode = 'rush' then
    if v_room.rush_preview_started_at is null then raise exception 'Wait for every player to adjust their board.'; end if;
    v_rush_seconds := case when v_room.pair_count <= 13 then 5 when v_room.pair_count <= 21 then 7 else 10 end;
    if now() < v_room.rush_preview_started_at + make_interval(secs => v_rush_seconds) then raise exception 'Wait for the preview to finish.'; end if;
  end if;

  if v_room.mode = 'clock' and now() >= v_room.started_at + make_interval(secs => v_room.time_limit_seconds) then
    perform public.finish_room(p_room_id);
    return;
  end if;

  v_second_match := v_room.deck[p_card_index + 1];
  if v_second_match = any(v_room.matched_pair_ids) then return; end if;
  if cardinality(v_room.flipped_indices) = 0 then
    update public.game_rooms set flipped_indices = array[p_card_index] where id = p_room_id;
    return;
  end if;

  v_first_match := v_room.deck[v_room.flipped_indices[1] + 1];
  if v_first_match = v_second_match then
    v_next_streak := v_player.streak + 1;
    v_points := case when v_room.mode = 'streak' then v_next_streak else 1 end;
    update public.room_players set score = score + v_points, streak = v_next_streak where id = v_player.id;
    update public.game_rooms set flipped_indices = flipped_indices || p_card_index,
      matched_pair_ids = matched_pair_ids || v_second_match, moves = moves + 1,
      turn_state = 'resolving', last_flip_was_match = true where id = p_room_id;
    insert into public.room_events(room_id, user_id, event_type, message, payload) values
      (p_room_id, auth.uid(), 'match', public.player_name(auth.uid()) || ' found a match!', jsonb_build_object('pair_id', v_second_match, 'points', v_points));
    if cardinality(v_room.matched_pair_ids) + 1 >= v_room.pair_count then perform public.finish_room(p_room_id); end if;
  else
    update public.game_rooms set flipped_indices = flipped_indices || p_card_index,
      moves = moves + 1, turn_state = 'resolving', last_flip_was_match = false where id = p_room_id;
    update public.room_players set streak = 0 where id = v_player.id;
    insert into public.room_events(room_id, user_id, event_type, message) values
      (p_room_id, auth.uid(), 'miss', public.player_name(auth.uid()) || ' missed. Next player!');
  end if;
end;
$$;

revoke all on function public.set_rush_board_ready(uuid) from public, anon;
grant execute on function public.set_rush_board_ready(uuid), public.flip_game_card(uuid, integer) to authenticated;
