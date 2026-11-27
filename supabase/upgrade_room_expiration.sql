-- Boricuir Memory: one-hour online room expiration.
-- Run once in Supabase Dashboard > SQL Editor after the other upgrade scripts.

create or replace function public.get_active_game_room()
returns uuid language plpgsql security definer set search_path = public as $$
declare v_room_id uuid;
begin
  delete from public.game_rooms where created_at <= now() - interval '1 hour';

  select gr.id into v_room_id
  from public.game_rooms gr
  join public.room_players rp on rp.room_id = gr.id
  where rp.user_id = auth.uid()
    and gr.status in ('waiting', 'playing')
    and gr.created_at > now() - interval '1 hour'
  order by gr.updated_at desc
  limit 1;

  return v_room_id;
end;
$$;

create or replace function public.reconnect_game_room(p_room_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  delete from public.game_rooms
  where id = p_room_id and created_at <= now() - interval '1 hour';

  return auth.uid() is not null and exists(
    select 1
    from public.game_rooms gr
    join public.room_players rp on rp.room_id = gr.id
    where gr.id = p_room_id
      and rp.user_id = auth.uid()
      and gr.status in ('waiting', 'playing')
      and gr.created_at > now() - interval '1 hour'
  );
end;
$$;

create or replace function public.expire_game_room(p_room_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'You must be signed in.'; end if;
  if not public.is_room_member(p_room_id) then return; end if;

  delete from public.game_rooms
  where id = p_room_id and created_at <= now() - interval '1 hour';
end;
$$;

create or replace function public.join_game_room(p_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_room public.game_rooms%rowtype; v_count integer; v_seat integer;
begin
  if auth.uid() is null then raise exception 'You must be signed in.'; end if;

  select * into v_room
  from public.game_rooms
  where code = upper(trim(p_code))
  for update;

  if not found then raise exception 'Room not found.'; end if;
  if v_room.created_at <= now() - interval '1 hour' then
    delete from public.game_rooms where id = v_room.id;
    raise exception 'This room has expired. Create a new room.';
  end if;
  if exists(select 1 from public.room_players where room_id = v_room.id and user_id = auth.uid()) then return v_room.id; end if;
  if v_room.status <> 'waiting' then raise exception 'This game has already started.'; end if;

  select count(*) into v_count from public.room_players where room_id = v_room.id;
  if v_count >= v_room.max_players then raise exception 'This room is full.'; end if;

  select candidate into v_seat
  from generate_series(0, v_room.max_players - 1) seats(candidate)
  where not exists(
    select 1 from public.room_players
    where room_id = v_room.id and seat_index = candidate
  )
  order by candidate
  limit 1;

  insert into public.room_players(room_id, user_id, seat_index)
  values(v_room.id, auth.uid(), v_seat);
  insert into public.room_events(room_id, user_id, event_type, message)
  values(v_room.id, auth.uid(), 'joined', public.player_name(auth.uid()) || ' joined the room.');
  return v_room.id;
end;
$$;

revoke all on function public.get_active_game_room(), public.reconnect_game_room(uuid), public.expire_game_room(uuid), public.join_game_room(text) from public, anon;
grant execute on function public.get_active_game_room(), public.reconnect_game_room(uuid), public.expire_game_room(uuid), public.join_game_room(text) to authenticated;
