import { supabase } from "./supabase";

export type Challenge = {
  id: string;
  title_en: string;
  title_es: string;
  description_en: string;
  description_es: string;
  target: number;
  progress: number;
  completed: boolean;
};

export type Progression = {
  level: number;
  xp: number;
  next_level_xp: number;
  total_games: number;
  total_wins: number;
  total_pairs: number;
  best_score: number;
  win_rate: number;
  achievements: Array<{ id: string; name_en: string; name_es: string; unlocked: boolean }>;
  daily: Challenge[];
  weekly: Challenge[];
};

export async function getPlayerProgression(): Promise<Progression | null> {
  if (!supabase) return null;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data, error } = await supabase.rpc("get_player_progression");
  if (error) throw error;
  return data as Progression;
}

