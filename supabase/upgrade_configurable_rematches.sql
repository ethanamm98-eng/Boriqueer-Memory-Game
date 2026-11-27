-- Run once in Supabase Dashboard > SQL Editor after upgrade_progression_rematches.sql.
-- Lets the room host choose a new mode and category set before voting for a rematch.

create or replace function public.request_configured_room_rematch(
  p_room_id uuid,
  p_mode text,
  p_categories text[]
)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_room public.game_rooms%rowtype;
  v_pair_count integer;
  v_time_limit integer;
begin
  select * into v_room from public.game_rooms where id = p_room_id for update;
  if not found or v_room.status <> 'finished' then raise exception 'The match is not finished.'; end if;
  if v_room.host_id <> auth.uid() then raise exception 'Only the host can change rematch settings.'; end if;
  if p_mode not in ('classic','clock','rush','streak','last-chance') then raise exception 'Invalid game mode.'; end if;
  if p_categories is null or cardinality(p_categories) not between 1 and 4 then raise exception 'Choose between 1 and 4 categories.'; end if;
  if cardinality(p_categories) <> (select count(distinct chosen.category) from unnest(p_categories) as chosen(category)) then raise exception 'Duplicate categories are not allowed.'; end if;
  if exists(select 1 from unnest(p_categories) as chosen(category) where chosen.category not in ('general','puerto-rico','sexual-health','identities')) then raise exception 'Invalid card category.'; end if;

  select sum(case chosen.category
    when 'general' then 28
    when 'puerto-rico' then 21
    when 'sexual-health' then 13
    when 'identities' then 13
    else 0 end)::integer
  into v_pair_count from unnest(p_categories) as chosen(category);

  v_time_limit := case
    when v_pair_count <= 6 then 60
    when v_pair_count <= 12 then 120
    when v_pair_count <= 20 then 210
    when v_pair_count <= 40 then 420
    else 900
  end;

  update public.game_rooms
  set mode = p_mode, categories = p_categories, pair_count = v_pair_count,
      time_limit_seconds = v_time_limit
  where id = p_room_id;

  perform public.request_room_rematch(p_room_id);
end;
$$;

revoke all on function public.request_configured_room_rematch(uuid, text, text[]) from public, anon;
grant execute on function public.request_configured_room_rematch(uuid, text, text[]) to authenticated;
