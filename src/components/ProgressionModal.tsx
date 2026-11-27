import { useEffect, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { getPlayerProgression, type Progression } from "../lib/progression";
import Icon from "./Icon";

const achievementIcons: Record<string, string> = {
  "first-game": "/progression-icons/boxing.svg",
  "first-win": "/progression-icons/sword.svg",
  "all-modes": "/progression-icons/search.svg",
  "ten-games": "/progression-icons/brain.svg",
};

const challengeIcons: Record<string, string> = {
  "daily-play": "/progression-icons/yoga.svg",
  "daily-pairs": "/progression-icons/treasure-map.svg",
  "daily-win": "/progression-icons/daily-specials.svg",
  "weekly-games": "/progression-icons/game.svg",
  "weekly-pairs": "/progression-icons/medal.svg",
  "weekly-modes": "/progression-icons/gift.svg",
};

const achievementDescriptions: Record<string, { en: string; es: string }> = {
  "first-game": { en: "Complete your first memory match.", es: "Completa tu primera partida de memoria." },
  "first-win": { en: "Earn your first game victory.", es: "Consigue tu primera victoria." },
  "all-modes": { en: "Play every available game mode.", es: "Juega todos los modos disponibles." },
  "ten-games": { en: "Complete ten memory matches.", es: "Completa diez partidas de memoria." },
  "hundred-pairs": { en: "Collect one hundred matching pairs.", es: "Colecciona cien pares iguales." },
};

export default function ProgressionModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { language } = useLanguage();
  const es = language === "es";
  const [data, setData] = useState<Progression | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setData(null);
    setLoading(true);
    setError("");
    void getPlayerProgression()
      .then(setData)
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load progression."))
      .finally(() => setLoading(false));
  }, [open]);

  useEffect(() => {
    const resetAfterLogout = () => {
      setData(null);
      setLoading(false);
      setError("");
    };
    window.addEventListener("boricuir:logged-out", resetAfterLogout);
    return () => window.removeEventListener("boricuir:logged-out", resetAfterLogout);
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [onClose, open]);

  if (!open) return null;
  const renderChallenges = (items: Progression["daily"], title: string) => (
    <section className="progression-section">
      <h3>{title}</h3>
      <div className="challenge-list">{items.map((challenge) => {
        const progress = Math.min(100, Math.round((challenge.progress / challenge.target) * 100));
        return <article className={`challenge-card ${challenge.completed ? "is-complete" : ""}`} key={challenge.id}>
          <span className="challenge-icon"><img src={challengeIcons[challenge.id]} alt="" aria-hidden="true" /></span>
          <div><strong>{es ? challenge.title_es : challenge.title_en}</strong><small>{es ? challenge.description_es : challenge.description_en}</small><div className="challenge-progress"><i style={{ width: `${progress}%` }} /></div></div>
          <b>{Math.min(challenge.progress, challenge.target)}/{challenge.target}</b>
        </article>;
      })}</div>
    </section>
  );

  return <div className="modal-backdrop progression-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="progression-dialog" role="dialog" aria-modal="true" aria-labelledby="progression-title">
      <header><div><span>{es ? "Tu recorrido" : "Your journey"}</span><h2 id="progression-title">{es ? "Progreso y desafíos" : "Progress & challenges"}</h2></div><button type="button" onClick={onClose} aria-label={es ? "Cerrar" : "Close"}>×</button></header>
      {loading && <div className="progression-loading"><div className="loading-spinner" />{es ? "Calculando tu progreso…" : "Calculating your progress…"}</div>}
      {error && <div className="online-error" role="alert">{error}<small>{es ? "Ejecuta supabase/upgrade_progression_rematches.sql en Supabase." : "Run supabase/upgrade_progression_rematches.sql in Supabase."}</small></div>}
      {data && <>
        <div className="level-hero"><div className="level-number"><span>{es ? "Nivel" : "Level"}</span><strong>{data.level}</strong></div><div className="level-progress-copy"><b>{data.xp} XP</b><small>{data.next_level_xp - data.xp} XP {es ? "para el próximo nivel" : "to next level"}</small><div className="level-track"><i style={{ width: `${Math.min(100, (data.xp / data.next_level_xp) * 100)}%` }} /></div></div></div>
        <div className="progression-stats"><span><b>{data.total_games}</b>{es ? "Partidas" : "Games"}</span><span><b>{data.total_wins}</b>{es ? "Victorias" : "Wins"}</span><span><b>{data.total_pairs}</b>{es ? "Pares" : "Pairs"}</span><span><b>{data.win_rate}%</b>{es ? "Éxito" : "Win rate"}</span></div>
        <section className="progression-section"><h3>{es ? "Logros" : "Achievements"}</h3><div className="achievement-grid">{data.achievements.map((achievement) => <div className={achievement.unlocked ? "is-unlocked" : ""} key={achievement.id}><span className="achievement-icon">{achievement.id === "hundred-pairs" ? <Icon name="trophy" /> : <img src={achievementIcons[achievement.id]} alt="" aria-hidden="true" />}</span><span className="achievement-name">{es ? achievement.name_es : achievement.name_en}</span><small className="achievement-description">{achievementDescriptions[achievement.id]?.[es ? "es" : "en"]}</small></div>)}</div></section>
        {renderChallenges(data.daily, es ? "Desafíos diarios" : "Daily challenges")}
        {renderChallenges(data.weekly, es ? "Desafíos semanales" : "Weekly challenges")}
      </>}
    </section>
  </div>;
}
