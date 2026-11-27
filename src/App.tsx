import { useCallback, useEffect, useRef, useState } from "react";
import HomeScreen from "./components/HomeScreen";
import GameScreen from "./components/GameScreen";
import Settings from "./components/Settings";
import AuthModal from "./components/AuthModal";
import AppHeader from "./components/AppHeader";
import OnlineHub from "./components/OnlineHub";
import OnlineGameScreen from "./components/OnlineGameScreen";
import AppFooter from "./components/AppFooter";
import CardLibrary from "./components/CardLibrary";
import LoadingScreen from "./components/LoadingScreen";
import AchievementUnlockOverlay from "./components/AchievementUnlockOverlay";
import LegalPage from "./components/LegalPage";
import type { GameConfig } from "./types";
import "./styles.css";
import { useAuth } from "./context/AuthContext";
import { getActiveOnlineRoom, reconnectOnlineRoom } from "./lib/onlineGame";

const ACTIVE_ROOM_KEY = "boricuir-active-room";
const DISMISSED_ROOM_KEY = "boricuir-dismissed-room";
type AppScreen = "home" | "game" | "online" | "library" | "privacy" | "terms";

function legalScreenFromHash(): "privacy" | "terms" | null {
  const hash = window.location.hash.toLowerCase();
  if (hash === "#privacy") return "privacy";
  if (hash === "#terms") return "terms";
  return null;
}

const DEFAULT_CONFIG: GameConfig = {
  mode: "classic",
  pairCount: 0,
  playerCount: 1,
  onlinePlayerCount: 2,
  botCount: 1,
  botDifficulty: "medium",
  categories: [],
};

export default function App() {
  const { recoveryMode, user, loading: authLoading } = useAuth();
  const invitedCode = new URLSearchParams(window.location.search).get("room")?.toUpperCase() || "";
  const [screen, setScreen] = useState<AppScreen>(invitedCode ? "online" : legalScreenFromHash() || "home");
  const [config, setConfig] = useState<GameConfig>(DEFAULT_CONFIG);
  const [authOpen, setAuthOpen] = useState(false);
  const [onlineRoomId, setOnlineRoomId] = useState<string | null>(null);
  const [resumableRoomId, setResumableRoomId] = useState<string | null>(null);
  const [startupLoading, setStartupLoading] = useState(true);
  const activeRoomCheckedRef = useRef(false);

  const finishStartup = useCallback(() =>
    setStartupLoading(false),
    []);

  const clearMatchCategories = useCallback(() => {
    setConfig((current) => ({ ...current, categories: [], pairCount: 0 }));
  }, []);

  const returnHomeAfterMatch = useCallback(() => {
    clearMatchCategories();
    setScreen("home");
  }, [clearMatchCategories]);

  useEffect(() => {
    if (recoveryMode) setAuthOpen(true);
  }, [recoveryMode]);

  useEffect(() => {
    const syncLegalRoute = () => {
      const legalScreen = legalScreenFromHash();
      if (legalScreen && !onlineRoomId) setScreen(legalScreen);
      else if (!legalScreen) setScreen((current) => current === "privacy" || current === "terms" ? "home" : current);
    };
    window.addEventListener("hashchange", syncLegalRoute);
    return () => window.removeEventListener("hashchange", syncLegalRoute);
  }, [onlineRoomId]);

  useEffect(() => {
    if (screen !== "privacy" && screen !== "terms") return;
    const frame = window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [screen]);

  useEffect(() => {
    const resetAfterLogout = () => {
      localStorage.removeItem(ACTIVE_ROOM_KEY);
      localStorage.removeItem(DISMISSED_ROOM_KEY);
      activeRoomCheckedRef.current = true;
      setOnlineRoomId(null);
      setResumableRoomId(null);
      setAuthOpen(false);
      setConfig(DEFAULT_CONFIG);
      setScreen("home");
      const url = new URL(window.location.href);
      url.searchParams.delete("room");
      url.hash = "";
      window.history.replaceState({}, "", `${url.pathname}${url.search}`);
    };
    window.addEventListener("boricuir:logged-out", resetAfterLogout);
    return () => window.removeEventListener("boricuir:logged-out", resetAfterLogout);
  }, []);

  const enterOnlineRoom = useCallback((roomId: string) => {
    localStorage.setItem(ACTIVE_ROOM_KEY, roomId);
    localStorage.removeItem(DISMISSED_ROOM_KEY);
    setOnlineRoomId(roomId);
    setResumableRoomId(null);
  }, []);

  const exitOnlineRoom = useCallback(() => {
    if (onlineRoomId) localStorage.setItem(DISMISSED_ROOM_KEY, onlineRoomId);
    localStorage.removeItem(ACTIVE_ROOM_KEY);
    setOnlineRoomId(null);
    clearMatchCategories();
    setScreen("home");
    const url = new URL(window.location.href);
    url.searchParams.delete("room");
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }, [clearMatchCategories, onlineRoomId]);

  useEffect(() => {
    if (authLoading || !user || onlineRoomId || activeRoomCheckedRef.current) return;
    activeRoomCheckedRef.current = true;
    const saved = localStorage.getItem(ACTIVE_ROOM_KEY);
    const dismissed = localStorage.getItem(DISMISSED_ROOM_KEY);
    void (async () => {
      try {
        const savedRoom = saved && saved !== dismissed && await reconnectOnlineRoom(saved) ? saved : null;
        const roomId = savedRoom || await getActiveOnlineRoom();
        if (roomId === dismissed) return;
        if (roomId) {
          localStorage.setItem(ACTIVE_ROOM_KEY, roomId);
          setResumableRoomId(roomId);
        }
        else localStorage.removeItem(ACTIVE_ROOM_KEY);
      } catch {
        localStorage.removeItem(ACTIVE_ROOM_KEY);
      }
    })();
  }, [authLoading, onlineRoomId, user]);

  if (startupLoading) return <LoadingScreen onComplete={finishStartup} />;

  return (
    <>
      <AppHeader
        onOpenAuth={() => setAuthOpen(true)}
        onHome={() => {
          // Active games use their own translated confirmation dialog.
          if (screen === "game" || onlineRoomId) return;
          if (screen === "privacy" || screen === "terms") window.history.replaceState({}, "", `${window.location.pathname}${window.location.search}`);
          setScreen("home");
        }}
      />
      {onlineRoomId ? (
        <OnlineGameScreen roomId={onlineRoomId} onLeave={exitOnlineRoom} />
      ) : screen === "game" ? (
        <GameScreen config={config} onHome={returnHomeAfterMatch} />
      ) : screen === "library" ? (
        <CardLibrary onBack={() => setScreen("home")} />
      ) : screen === "privacy" || screen === "terms" ? (
        <LegalPage type={screen} onBack={() => {
          window.history.replaceState({}, "", `${window.location.pathname}${window.location.search}`);
          setScreen("home");
        }} />
      ) : screen === "online" ? (
        <OnlineHub config={config} initialCode={invitedCode} onBack={() => setScreen("home")} onEnterRoom={enterOnlineRoom} onRequestAuth={() => setAuthOpen(true)} />
      ) : (
        <HomeScreen config={config} onChange={setConfig} onStart={() => setScreen("game")} onOnline={() => setScreen("online")} onLibrary={() => setScreen("library")} resumableRoomId={resumableRoomId} onResumeRoom={enterOnlineRoom} />
      )}
      <Settings />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <AchievementUnlockOverlay />
      <AppFooter />
    </>
  );
}
