-- Boricuir Memory: increase Last Chance mode from five lives to seven.
-- Run once in Supabase Dashboard > SQL Editor for an existing database.

alter table public.game_rooms alter column lives set default 7;

-- Waiting matches have not begun, so they can safely receive the new total.
update public.game_rooms
set lives = 7
where mode = 'last-chance'
  and status = 'waiting'
  and started_at is null;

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

revoke all on function public.request_room_rematch(uuid) from public, anon;
grant execute on function public.request_room_rematch(uuid) to authenticated;
