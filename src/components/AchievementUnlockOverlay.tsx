import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { getPlayerProgression, type Progression } from "../lib/progression";
import Icon from "./Icon";

type Achievement = Progression["achievements"][number];

const achievementIcons: Record<string, string> = {
  "first-game": "/progression-icons/boxing.svg",
  "first-win": "/progression-icons/sword.svg",
  "all-modes": "/progression-icons/search.svg",
  "ten-games": "/progression-icons/brain.svg",
};

const descriptions: Record<string, { en: string; es: string }> = {
  "first-game": { en: "You completed your first memory match.", es: "Completaste tu primera partida de memoria." },
  "first-win": { en: "You earned your first game victory.", es: "Conseguiste tu primera victoria." },
  "all-modes": { en: "You played every available game mode.", es: "Jugaste todos los modos disponibles." },
  "ten-games": { en: "You completed ten memory matches.", es: "Completaste diez partidas de memoria." },
  "hundred-pairs": { en: "You collected one hundred matching pairs.", es: "Coleccionaste cien pares iguales." },
};

export default function AchievementUnlockOverlay() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const [queue, setQueue] = useState<Achievement[]>([]);
  const unlockedRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);
  const checkingRef = useRef(false);
  const active = queue[0];
  const es = language === "es";

  const readProgression = useCallback(async (announce: boolean) => {
    if (!user || checkingRef.current) return;
    checkingRef.current = true;
    try {
      const progression = await getPlayerProgression();
      if (!progression) return;
      const unlocked = progression.achievements.filter((achievement) => achievement.unlocked);
      if (announce && initializedRef.current) {
        const newlyUnlocked = unlocked.filter((achievement) => !unlockedRef.current.has(achievement.id));
        if (newlyUnlocked.length) {
          setQueue((current) => {
            const queuedIds = new Set(current.map((achievement) => achievement.id));
            return [...current, ...newlyUnlocked.filter((achievement) => !queuedIds.has(achievement.id))];
          });
        }
      }
      unlockedRef.current = new Set(unlocked.map((achievement) => achievement.id));
      initializedRef.current = true;
    } catch {
      // Progression is optional; gameplay should continue if it is unavailable.
    } finally {
      checkingRef.current = false;
    }
  }, [user]);

  useEffect(() => {
    unlockedRef.current = new Set();
    initializedRef.current = false;
    setQueue([]);
    if (user) void readProgression(false);
  }, [readProgression, user]);

  useEffect(() => {
    if (!user) return;
    let timer = 0;
    const checkForUnlocks = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void readProgression(true), 350);
    };
    const reset = () => {
      window.clearTimeout(timer);
      unlockedRef.current = new Set();
      initializedRef.current = false;
      setQueue([]);
    };
    window.addEventListener("boricuir:progression-updated", checkForUnlocks);
    window.addEventListener("boricuir:logged-out", reset);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("boricuir:progression-updated", checkForUnlocks);
      window.removeEventListener("boricuir:logged-out", reset);
    };
  }, [readProgression, user]);

  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => setQueue((current) => current.slice(1)), 5200);
    return () => window.clearTimeout(timer);
  }, [active]);

  if (!active) return null;

  return (
    <div className="achievement-unlock-overlay" role="status" aria-live="polite">
      <div className="achievement-unlock-glow" />
      <section className="achievement-unlock-card">
        <span className="achievement-unlock-spark spark-one" />
        <span className="achievement-unlock-spark spark-two" />
        <span className="achievement-unlock-spark spark-three" />
        <div className="achievement-unlock-icon">
          {active.id === "hundred-pairs"
            ? <Icon name="trophy" />
            : <img src={achievementIcons[active.id]} alt="" aria-hidden="true" />}
        </div>
        <div className="achievement-unlock-copy">
          <span>{es ? "¡Logro desbloqueado!" : "Achievement unlocked!"}</span>
          <h2>{es ? active.name_es : active.name_en}</h2>
          <p>{descriptions[active.id]?.[es ? "es" : "en"]}</p>
        </div>
        <div className="achievement-unlock-progress"><i /></div>
      </section>
    </div>
  );
}
