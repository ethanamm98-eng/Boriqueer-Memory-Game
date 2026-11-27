-- Run this once in Supabase Dashboard > SQL Editor for an existing project.
-- Repairs online game completion after rematch progression changed the
-- leaderboard uniqueness key from (room_id, user_id) to include the round.

alter table public.leaderboard_entries
  add column if not exists rematch_round integer not null default 0;

alter table public.leaderboard_entries
  add column if not exists won boolean not null default false;

alter table public.leaderboard_entries
  drop constraint if exists leaderboard_entries_room_id_user_id_key;

create unique index if not exists leaderboard_room_round_user_idx
  on public.leaderboard_entries(room_id, rematch_round, user_id)
  where room_id is not null;

create or replace function public.capture_online_leaderboard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.status <> 'finished' and new.status = 'finished' then
    insert into public.leaderboard_entries(
      user_id, mode, score, pairs, moves, duration_seconds,
      game_type, room_id, rematch_round, won
    )
    select
      rp.user_id,
      new.mode,
      rp.score,
      cardinality(new.matched_pair_ids),
      new.moves,
      greatest(
        0,
        extract(epoch from (
          coalesce(new.finished_at, now()) - coalesce(new.started_at, new.created_at)
        ))::integer
      ),
      'online',
      new.id,
      new.rematch_round,
      rp.user_id = any(new.winner_ids)
    from public.room_players rp
    where rp.room_id = new.id
    on conflict do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists game_room_leaderboard on public.game_rooms;
create trigger game_room_leaderboard
after update of status on public.game_rooms
for each row execute function public.capture_online_leaderboard();

-- Rooms whose final update previously rolled back remain playable. The next
-- final-card request can now finish normally without the trigger aborting it.
