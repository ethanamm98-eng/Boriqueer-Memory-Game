import { supabase } from "./supabase";
import type { GameConfig, OnlineRoom, RoomEvent, RoomPlayer } from "../types";
import { getSelectedPairCount, normalizeCategorySelection } from "../data/cardCategories";

function requireSupabase() {
  if (!supabase) throw new Error("Add your Supabase URL and anon key to the .env file first.");
  return supabase;
}

export async function createOnlineRoom(config: GameConfig) {
  const client = requireSupabase();
  const categories = normalizeCategorySelection(config.categories);
  if (categories.length === 0) throw new Error("Choose at least one card category.");
  const { data, error } = await client.rpc("create_game_room", {
    p_mode: config.mode,
    p_pair_count: getSelectedPairCount(categories),
    p_max_players: config.onlinePlayerCount,
    p_categories: categories,
  });
  if (error) throw error;
  if (!data) throw new Error("Supabase did not return a room. Run supabase/upgrade_fix_private_rooms.sql and try again.");
  return data as string;
}

export async function joinOnlineRoom(code: string) {
  const client = requireSupabase();
  const { data, error } = await client.rpc("join_game_room", { p_code: code.trim().toUpperCase() });
  if (error) throw error;
  return data as string;
}

export async function leaveOnlineRoom(roomId: string) {
  const client = requireSupabase();
  const { error } = await client.rpc("leave_game_room", { p_room_id: roomId });
  if (error) throw error;
}

export async function setPlayerReady(roomId: string, ready: boolean) {
  const client = requireSupabase();
  const { error } = await client.rpc("set_player_ready", { p_room_id: roomId, p_ready: ready });
  if (error) throw error;
}

export async function startOnlineRoom(roomId: string) {
  const client = requireSupabase();
  const { error } = await client.rpc("start_game_room", { p_room_id: roomId });
  if (error) throw error;
}

export async function setRushBoardReady(roomId: string) {
  const client = requireSupabase();
  const { error } = await client.rpc("set_rush_board_ready", { p_room_id: roomId });
  if (error) throw new Error(error.message || "The board-ready status could not be saved.");
}

export async function flipOnlineCard(roomId: string, cardIndex: number) {
  const client = requireSupabase();
  const { error } = await client.rpc("flip_game_card", { p_room_id: roomId, p_card_index: cardIndex });
  if (error) throw new Error(error.message || "The card could not be flipped.");
}

export async function resolveOnlineTurn(roomId: string) {
  const client = requireSupabase();
  const { error } = await client.rpc("resolve_game_turn", { p_room_id: roomId });
  if (error) throw error;
}

export async function finishTimedOutRoom(roomId: string) {
  const client = requireSupabase();
  const { error } = await client.rpc("finish_timed_out_room", { p_room_id: roomId });
  if (error) throw error;
}

export async function expireOnlineRoom(roomId: string) {
  const client = requireSupabase();
  const { error } = await client.rpc("expire_game_room", { p_room_id: roomId });
  if (error) throw error;
}

export async function requestRoomRematch(roomId: string) {
  const client = requireSupabase();
  const { error } = await client.rpc("request_room_rematch", { p_room_id: roomId });
  if (error) throw error;
}

export async function requestConfiguredRoomRematch(roomId: string, mode: GameConfig["mode"], categories: GameConfig["categories"]) {
  const client = requireSupabase();
  const selectedCategories = normalizeCategorySelection(categories);
  if (selectedCategories.length === 0) throw new Error("Choose at least one card category.");
  const { error } = await client.rpc("request_configured_room_rematch", {
    p_room_id: roomId,
    p_mode: mode,
    p_categories: selectedCategories,
  });
  if (error) throw new Error(error.message || "The rematch settings could not be saved.");
}

export async function getActiveOnlineRoom() {
  const client = requireSupabase();
  const { data, error } = await client.rpc("get_active_game_room");
  if (error) throw error;
  return (data as string | null) || null;
}

export async function reconnectOnlineRoom(roomId: string) {
  const client = requireSupabase();
  const { data, error } = await client.rpc("reconnect_game_room", { p_room_id: roomId });
  if (error) throw error;
  return Boolean(data);
}

export async function getOnlineRoom(roomId: string) {
  const client = requireSupabase();
  const [{ data: room, error: roomError }, { data: players, error: playersError }, { data: events }] = await Promise.all([
    client.from("game_rooms").select("*").eq("id", roomId).single(),
    client.from("room_players").select("*, profile:profiles(display_name, avatar_url)").eq("room_id", roomId).order("seat_index"),
    client.from("room_events").select("*").eq("room_id", roomId).order("created_at", { ascending: false }).limit(20),
  ]);
  if (roomError) throw roomError;
  if (playersError) throw playersError;
  return {
    room: room as OnlineRoom,
    players: (players ?? []) as unknown as RoomPlayer[],
    events: (events ?? []) as RoomEvent[],
  };
}
