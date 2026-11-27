import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useAuth } from "../context/AuthContext";
import { useAudio } from "../audio/AudioProvider";
import { useOnlineRoom } from "../hooks/useOnlineRoom";
import { expireOnlineRoom, finishTimedOutRoom, flipOnlineCard, leaveOnlineRoom, requestConfiguredRoomRematch, requestRoomRematch, resolveOnlineTurn, setPlayerReady, setRushBoardReady, startOnlineRoom } from "../lib/onlineGame";
import { getGameModes, getRushPreviewSeconds, LAST_CHANCE_LIVES } from "../data/gameModes";
import CardArtPreview from "./CardArtPreview";
import ConfirmDialog from "./ConfirmDialog";

const REMOTE_CARD_PREVIEW_DELAY_MS = 700;
const REMOTE_PAIR_HOLD_MS = 2000;
import { useLanguage } from "../context/LanguageContext";
import Icon from "./Icon";
import DeckZoomControls, { MOBILE_CARD_WIDTHS } from "./DeckZoomControls";
import InvitePlayers from "./InvitePlayers";
import Confetti from "./Confetti";
import LeaderboardOverlay from "./LeaderboardOverlay";
import { ALL_CATEGORY_IDS, PLAYABLE_CATEGORIES, getCardCategory, getCardImage, getCategoriesLabel, getCategoryLabel, getSelectedPairCount } from "../data/cardCategories";
import { useAccessibility } from "../context/AccessibilityContext";
import { formatGameTime } from "../lib/formatTime";
import CategoryArtwork from "./CategoryArtwork";

type OnlineGameScreenProps = { roomId: string; onLeave: () => void };

const ONLINE_ROOM_LIFETIME_MS = 60 * 60 * 1000;

export default function OnlineGameScreen({ roomId, onLeave }: OnlineGameScreenProps) {
  const { user, refreshProfile } = useAuth();
  const { language, t } = useLanguage();
  const { playEffect, startMusic, stopCelebration } = useAudio();
  const { settings: accessibility } = useAccessibility();
  const { room, players, events, onlineUserIds, loading, error, refresh, connectionStatus } = useOnlineRoom(roomId);
  const [actionError, setActionError] = useState("");
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [nowMs, setNowMs] = useState(Date.now());
  const [artPreview, setArtPreview] = useState<string | null>(null);
  const [remotePreviewContext, setRemotePreviewContext] = useState<string | null>(null);
  const [remoteHighlights, setRemoteHighlights] = useState<number[]>([]);
  const [remoteHistory, setRemoteHistory] = useState<number[]>([]);
  const [remotePairHold, setRemotePairHold] = useState<number[]>([]);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [deckZoom, setDeckZoom] = useState(2);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showEndgameHint, setShowEndgameHint] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [pendingFlipIndex, setPendingFlipIndex] = useState<number | null>(null);
  const [optimisticFlips, setOptimisticFlips] = useState<number[]>([]);
  const [rematchMode, setRematchMode] = useState(room?.mode || "classic");
  const [rematchCategories, setRematchCategories] = useState(room?.categories || []);
  const closeArtPreview = useCallback(() => { setArtPreview(null); setRemotePreviewContext(null); }, []);
  const previousMatchedRef = useRef(0);
  const previousStatusRef = useRef<string | null>(null);
  const previousFlippedIndicesRef = useRef<number[]>([]);
  const remoteHighlightTimerRef = useRef<number | null>(null);
  const remoteHistoryTimerRef = useRef<number | null>(null);
  const remotePairHoldTimerRef = useRef<number | null>(null);
  const remoteHighlightsRef = useRef<number[]>([]);
  const remotePreviewTimersRef = useRef<number[]>([]);
  const copiedCodeTimerRef = useRef<number | null>(null);

  const me = players.find((player) => player.user_id === user?.id);
  const currentPlayer = players.find((player) => player.seat_index === room?.current_player_index);
  const rushPreviewDuration = getRushPreviewSeconds(room?.pair_count || 0);
  const rushWaitingForBoards = room?.mode === "rush" && room.status === "playing" && !room.rush_preview_started_at;
  const rushPreviewEndMs = room?.rush_preview_started_at ? new Date(room.rush_preview_started_at).getTime() + rushPreviewDuration * 1000 : 0;
  const rushPreviewSeconds = room?.mode === "rush" && rushPreviewEndMs > nowMs ? Math.max(0, Math.ceil((rushPreviewEndMs - nowMs) / 1000)) : 0;
  const rushPreviewActive = rushPreviewSeconds > 0;
  const isMyTurn = room?.status === "playing" && room.turn_state === "ready" && !rushWaitingForBoards && !rushPreviewActive && currentPlayer?.user_id === user?.id;
  const mode = getGameModes(language).find((item) => item.id === room?.mode);
  const canStart = Boolean(room && user?.id === room.host_id && players.length >= 2 && players.every((player) => player.is_ready));
  const rematchVotes = players.filter((player) => player.rematch_ready).length;

  useEffect(() => {
    if (!room || room.status !== "finished") return;
    setRematchMode(room.mode);
    setRematchCategories(room.categories?.length ? room.categories : ALL_CATEGORY_IDS);
  }, [room?.id, room?.rematch_round, room?.status]);

  useEffect(() => {
    startMusic();
  }, [startMusic]);

  useEffect(() => () => stopCelebration(), [stopCelebration]);

  useEffect(() => { const warn = (event: BeforeUnloadEvent) => { if (room?.status === "playing") { event.preventDefault(); event.returnValue = "" } }; window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn) }, [room?.status]);

  useEffect(() => {
    if (room?.status !== "playing") return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [room?.status]);

  useEffect(() => {
    if (!room?.created_at) return;
    const expiresAt = new Date(room.created_at).getTime() + ONLINE_ROOM_LIFETIME_MS;
    const expire = () => {
      stopCelebration();
      void expireOnlineRoom(room.id).catch(() => undefined);
      onLeave();
    };
    const remaining = expiresAt - Date.now();
    if (remaining <= 0) {
      expire();
      return;
    }
    const timer = window.setTimeout(expire, remaining);
    return () => window.clearTimeout(timer);
  }, [onLeave, room?.created_at, room?.id, stopCelebration]);

  useEffect(() => {
    if (!room || room.mode !== "clock" || room.status !== "playing" || !room.started_at) return;
    const update = () => {
      const end = new Date(room.started_at!).getTime() + room.time_limit_seconds * 1000;
      const remaining = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setSecondsRemaining(remaining);
      if (remaining === 0) void finishTimedOutRoom(room.id).catch(() => undefined);
    };
    update();
    const timer = window.setInterval(update, 500);
    return () => window.clearInterval(timer);
  }, [room?.id, room?.mode, room?.started_at, room?.status, room?.time_limit_seconds]);

  const flippedPairKey = room?.flipped_indices.join("-") ?? "";

  useEffect(() => () => {
    if (remoteHighlightTimerRef.current !== null) window.clearTimeout(remoteHighlightTimerRef.current);
    if (remoteHistoryTimerRef.current !== null) window.clearTimeout(remoteHistoryTimerRef.current);
    if (remotePairHoldTimerRef.current !== null) window.clearTimeout(remotePairHoldTimerRef.current);
    if (copiedCodeTimerRef.current !== null) window.clearTimeout(copiedCodeTimerRef.current);
    remotePreviewTimersRef.current.forEach((timer) => window.clearTimeout(timer));
  }, []);

  useEffect(() => {
    if (!room) return;
    setOptimisticFlips([...room.flipped_indices]);
  }, [flippedPairKey, room?.id, room?.status]);

  useEffect(() => {
    if (!room) {
      previousFlippedIndicesRef.current = [];
      return;
    }

    const previous = previousFlippedIndicesRef.current;
    const newlyFlipped = room.flipped_indices.filter((index) => !previous.includes(index));
    previousFlippedIndicesRef.current = [...room.flipped_indices];

    // The local click handler already opens this preview for the current user.
    // Realtime updates open it for everyone else watching the turn.
    if (currentPlayer?.user_id === user?.id || newlyFlipped.length === 0) return;
    const latestIndex = newlyFlipped[newlyFlipped.length - 1];
    const matchId = room.deck[latestIndex];
    if (!matchId) return;
    const playerName = currentPlayer?.profile?.display_name || t("player");

    // A new remote flip always returns the spectator to the board immediately.
    // This prevents a fast second pick from being hidden behind the first preview.
    remotePreviewTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    remotePreviewTimersRef.current = [];
    setArtPreview(null);
    setRemotePreviewContext(null);

    if (previous.length === 0 && remoteHighlightsRef.current.length > 0) {
      setRemoteHistory((history) => Array.from(new Set([...history, ...remoteHighlightsRef.current])).filter((index) => index !== latestIndex).slice(-6));
      if (remoteHistoryTimerRef.current !== null) window.clearTimeout(remoteHistoryTimerRef.current);
      remoteHistoryTimerRef.current = window.setTimeout(() => setRemoteHistory([]), 2000);
    }
    const nextHighlights = previous.length === 0 ? [latestIndex] : Array.from(new Set([...remoteHighlightsRef.current, latestIndex])).slice(-2);
    remoteHighlightsRef.current = nextHighlights;
    setRemoteHighlights(nextHighlights);
    if (remoteHighlightTimerRef.current !== null) window.clearTimeout(remoteHighlightTimerRef.current);
    remoteHighlightTimerRef.current = window.setTimeout(() => {
      remoteHighlightsRef.current = [];
      setRemoteHighlights([]);
    }, 2000);
    playEffect("flip");

    if (nextHighlights.length === 2) {
      // Preserve both faces locally after the server resolves the pair. The
      // hold includes the second-card expansion plus time back on the board.
      setRemotePairHold(nextHighlights);
      if (remotePairHoldTimerRef.current !== null) window.clearTimeout(remotePairHoldTimerRef.current);
      remotePairHoldTimerRef.current = window.setTimeout(() => setRemotePairHold([]), REMOTE_PAIR_HOLD_MS);
    } else {
      setRemotePairHold([]);
      if (remotePairHoldTimerRef.current !== null) window.clearTimeout(remotePairHoldTimerRef.current);
    }

    // Open every remote pick, including the second card. A fast second pick
    // closes the first preview immediately, reveals the board flip, then opens
    // the newly selected artwork after the same short observation delay.
    const previewTimer = window.setTimeout(() => {
      setRemotePreviewContext(language === "es" ? `${playerName} reveló esta carta` : `${playerName} revealed this card`);
      if (!accessibility.disableCardPreview) setArtPreview(getCardImage(matchId));
    }, REMOTE_CARD_PREVIEW_DELAY_MS);
    remotePreviewTimersRef.current.push(previewTimer);
  }, [accessibility.disableCardPreview, currentPlayer?.profile?.display_name, currentPlayer?.user_id, flippedPairKey, language, playEffect, room, t, user?.id]);

  useEffect(() => {
    if (!room?.id || room.turn_state !== "resolving" || room.flipped_indices.length !== 2) return;

    // Realtime player/event updates can replace the room object while this timer
    // is running. Primitive dependencies keep those unrelated updates from
    // cancelling the pair resolver before it fires.
    const timer = window.setTimeout(async () => {
      try {
        await resolveOnlineTurn(room.id);
        await refresh();
      } catch (cause) {
        setActionError(cause instanceof Error ? cause.message : "The pair could not be resolved. Please try again.");
      }
    }, room.last_flip_was_match ? 450 : 900);

    return () => window.clearTimeout(timer);
  }, [flippedPairKey, refresh, room?.id, room?.last_flip_was_match, room?.turn_state]);

  useEffect(() => {
    if (!room) return;
    if (room.matched_pair_ids.length > previousMatchedRef.current) playEffect("match");
    else if (room.turn_state === "resolving" && room.last_flip_was_match === false) playEffect("mismatch");
    previousMatchedRef.current = room.matched_pair_ids.length;
  }, [playEffect, room?.last_flip_was_match, room?.matched_pair_ids.length, room?.turn_state]);

  useEffect(() => {
    if (!room) return;
    if (previousStatusRef.current === "waiting" && room.status === "playing") {
      playEffect("start");
    }
    if (previousStatusRef.current === "playing" && room.status === "finished") {
      const won = Boolean(user?.id && room.winner_ids.includes(user.id));
      playEffect(won ? "win" : "lose");
      if (won) { playEffect("cheer"); playEffect("clap"); }
      void refreshProfile()
        .then(() => window.dispatchEvent(new Event("boricuir:progression-updated")))
        .catch(() => undefined);
      setShowLeaderboard(true);
    }
    previousStatusRef.current = room.status;
  }, [playEffect, room?.status, room?.winner_ids, user?.id]);

  useEffect(() => {
    if (room?.mode === "clock" && room.status === "playing" && secondsRemaining > 0 && secondsRemaining <= 10) playEffect("warning");
  }, [playEffect, room?.mode, room?.status, secondsRemaining]);

  useEffect(() => {
    const remainingPairs = room ? room.pair_count - room.matched_pair_ids.length : 0;
    const canHint = Boolean(room && remainingPairs === 3 && isMyTurn && room.flipped_indices.length < 2);
    setShowEndgameHint(false);
    if (!canHint) return;
    const timer = window.setTimeout(() => setShowEndgameHint(true), 2000);
    return () => window.clearTimeout(timer);
  }, [flippedPairKey, isMyTurn, room?.matched_pair_ids.length, room?.pair_count]);

  const winnerNames = useMemo(() => players.filter((player) => room?.winner_ids.includes(player.user_id)).map((player) => player.profile?.display_name || `Player ${player.seat_index + 1}`), [players, room?.winner_ids]);

  async function perform(action: () => Promise<void>) {
    setActionError("");
    try { await action(); }
    catch (cause) { setActionError(cause instanceof Error ? cause.message : "That action could not be completed."); }
  }

  async function copyRoomCode() {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopiedCode(true);
      if (copiedCodeTimerRef.current !== null) window.clearTimeout(copiedCodeTimerRef.current);
      copiedCodeTimerRef.current = window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setActionError(language === "es" ? "No se pudo copiar el código." : "The room code could not be copied.");
    }
  }

  async function handleCardFlip(index: number, matchId: number) {
    if (!room || pendingFlipIndex !== null || !isMyTurn || rushWaitingForBoards || rushPreviewActive || room.turn_state !== "ready") return;
    setActionError("");
    setPendingFlipIndex(index);
    setOptimisticFlips((current) => Array.from(new Set([...current, index])));
    setShowEndgameHint(false);
    playEffect("flip");
    setRemotePreviewContext(null);
    if (!accessibility.disableCardPreview) setArtPreview(getCardImage(matchId));

    try {
      await flipOnlineCard(room.id, index);
      await refresh();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "That action could not be completed.";
      const staleRequest = /already flipped|already matched|current pair|not active|not your turn/i.test(message);
      await refresh().catch(() => undefined);
      if (!staleRequest) setActionError(message);
    } finally {
      setPendingFlipIndex(null);
    }
  }

  function leave() {
    stopCelebration();
    // Never make navigation depend on the network or the installed database
    // migration. Server cleanup continues after the UI exits.
    void leaveOnlineRoom(roomId).catch(() => undefined);
    onLeave();
  }

  function voteForRematch() {
    if (!room || !me || me.rematch_ready) return;
    if (user?.id === room.host_id) {
      if (!rematchCategories.length) {
        setActionError(language === "es" ? "Selecciona al menos una categoría." : "Select at least one category.");
        return;
      }
      void perform(() => requestConfiguredRoomRematch(room.id, rematchMode, rematchCategories));
      return;
    }
    void perform(() => requestRoomRematch(room.id));
  }

  if (loading) return <main className="online-shell centered-state"><div className="loading-spinner" /><p>{t("joiningRoom")}</p></main>;
  if (error || !room) return <main className="online-shell centered-state"><h1>{t("roomUnavailable")}</h1><p>{error || t("roomMissing")}</p><button onClick={onLeave}>{t("returnHome")}</button></main>;

  if (room.status === "waiting") {
    return (
      <main className="online-shell lobby-shell">
        <section className="lobby-wrap">
          <header className="lobby-header">
            <button className="home-button" type="button" onClick={leave}>
              <Icon name="arrowLeft" />
            </button>
            <div>
              <span className="hero-kicker">{t("privateRoom")}
              </span>
              <h1>{t("waitingPlayers")}</h1></div><span className="live-pill"><i /> {t("online")}</span>
          </header>
          <section className="invite-code-panel"><small>{t("shareCode")}</small><strong>{room.code}</strong><button type="button" className={copiedCode ? "is-copied" : ""} aria-live="polite" onClick={() => void copyRoomCode()}>{copiedCode ? (language === "es" ? "¡Copiado!" : "Copied!") : t("copyCode")}</button></section>
          <InvitePlayers code={room.code} />
          <section className="lobby-panel">
            <div className="lobby-title"><div><h2>{t("players")}</h2><p>{players.length} / {room.max_players} {t("players")}</p></div><span>{players.filter((player) => player.is_ready).length}/{players.length} {t("ready")}</span></div>
            <div className="lobby-player-list">{Array.from({ length: room.max_players }, (_, index) => {
              const player = players.find((item) => item.seat_index === index);
              return player ? <div className="lobby-player" key={player.id}><span className="online-avatar">{player.profile?.avatar_url ? <img src={player.profile.avatar_url} alt="" /> : (player.profile?.display_name || "P").charAt(0)}</span><div><strong title={player.profile?.display_name || `${t("player")} ${index + 1}`}>{player.profile?.display_name || `${t("player")} ${index + 1}`}{player.user_id === room.host_id && <small> {t("host")}</small>}</strong><span>{onlineUserIds.includes(player.user_id) ? t("onlineNow") : t("connectingDots")}</span></div><b className={player.is_ready ? "is-ready" : ""}>{player.is_ready ? t("ready") : t("notReady")}</b></div>
                : <div className="lobby-player empty-player" key={index}><span><Icon name="plus" /></span><p>{t("waitingForPlayer")} {index + 1}</p></div>;
            })}</div>
            <div className="lobby-actions">
              {me && user?.id !== room.host_id &&
                <button
                  type="button"
                  className={`online-secondary ${!me.is_ready ? "ready-button" : ""}`}
                  onClick={() => perform(() => setPlayerReady(room.id, !me.is_ready))}>{me.is_ready ? t("notReady") : t("imReady")}</button>}
              {user?.id === room.host_id && <button type="button" className="online-primary" disabled={!canStart} data-sound="custom" onClick={() => perform(() => startOnlineRoom(room.id))}>{players.length < 2 ? t("waitingAnother") : !players.every((player) => player.is_ready) ? t("waitingReady") : t("startGame")}</button>}
            </div>
          </section>
          {(actionError || events[0]) && <div className={`room-toast ${actionError ? "is-error" : ""}`}>{actionError || events[0]?.message}</div>}
        </section>
      </main>
    );
  }

  const gameplayStartedAt = room.mode === "rush" && room.rush_preview_started_at ? new Date(room.rush_preview_started_at).getTime() + rushPreviewDuration * 1000 : room.started_at ? new Date(room.started_at).getTime() : 0;
  const elapsed = gameplayStartedAt ? Math.max(0, Math.floor((nowMs - gameplayStartedAt) / 1000)) : 0;
  const displayTime = room.mode === "clock" ? secondsRemaining : elapsed;
  const activeRoomCategories = room.categories?.length ? room.categories : ALL_CATEGORY_IDS;
  const headerArtworkCategories = activeRoomCategories.length === ALL_CATEGORY_IDS.length ? (["all"] as const) : activeRoomCategories;
  const categoryStyleId = activeRoomCategories.length === 1 ? activeRoomCategories[0] : activeRoomCategories.length === ALL_CATEGORY_IDS.length ? "all" : "multiple";

  return (
    <main className="game-shell online-game-shell" onPointerDown={stopCelebration}>
      {connectionStatus !== "connected" && <div className={`connection-banner is-${connectionStatus}`} role="status"><span className="loading-spinner" /><div><strong>{connectionStatus === "offline" ? (language === "es" ? "Sin conexión" : "You’re offline") : (language === "es" ? "Reconectando…" : "Reconnecting…")}</strong><small>{language === "es" ? "Tu lugar y la partida están protegidos." : "Your seat and game are being preserved."}</small></div></div>}
      <section className="game-wrap">
        <header className="game-header enhanced-game-header online-match-header"><div className="online-match-header-main"><div className="game-title-row"><button className="home-button" type="button" onClick={() => setConfirmQuit(true)}><Icon name="arrowLeft" /></button><div><div className={`eyebrow game-mode-eyebrow accent-${mode?.accent || "pink"}`}>{mode && <Icon name={mode.icon} />} {mode?.shortName} {t("mode")}</div><h1>Boricuir Memory</h1></div></div><div className="game-actions"><span className={`active-mode-pill accent-${mode?.accent || "pink"}`}>{mode && <Icon name={mode.icon} />} {mode?.name}</span><span className="match-room-code">{t("roomCode")} <strong>{room.code}</strong></span></div></div><div className="match-category-line"><span className="match-category-label">{language === "es" ? "Categoría" : "Category"}</span><span className="match-category-icons">{headerArtworkCategories.map((category) => <CategoryArtwork category={category} key={category} />)}</span><span className="category-pill" data-category={categoryStyleId}>{getCategoriesLabel(activeRoomCategories, language)}</span></div></header>
        <div className="score-strip enhanced-score-strip">
          <div className="score-item">
            <span>{t("matches")}</span>
            <strong>{room.matched_pair_ids.length}
              <small> / {room.pair_count}</small>
            </strong></div><div className="score-item">
            <span>{t("moves")}</span><strong>{room.moves}

            </strong>
          </div>
          <div className={`score-item ${room.mode === "clock" && secondsRemaining <= 10 ? "is-urgent" : ""}`}>
            <span>{room.mode === "clock" ? t("timeLeft") : t("time")}
            </span>
            <strong>
              {formatGameTime(displayTime)}
            </strong>
          </div>{room.mode === "last-chance" && <div className="score-item special-stat"><span>{t("lives")}</span>
            <strong className="lives-display">
              {Array.from({ length: LAST_CHANCE_LIVES }, (_, i) =>
                <Icon key={i} name="heart" className={i < room.lives ? "is-filled" : ""} />)}
            </strong>
          </div>}
          <div className="progress-wrap">
            <div className="progress-label">
              <span>{t("progress")}</span>
              <strong>{Math.round(room.matched_pair_ids.length / room.pair_count * 100)}%</strong></div><div className="progress-track"><div className="progress-fill" style={{ width: `${room.matched_pair_ids.length / room.pair_count * 100}%` }} /></div></div></div>
        {rushPreviewSeconds > 0 && <div className="preview-banner">
          <span className="preview-count">{rushPreviewSeconds}</span>
          <div>
            <strong>{t("memorize")}</strong>
            <small>{t("devicesBegin")}</small>
          </div>
        </div>}
        <div className={`turn-banner ${isMyTurn && !rushPreviewActive ? "is-mine" : ""} ${!isMyTurn && !rushWaitingForBoards && !rushPreviewActive ? "is-opponent" : ""} ${rushWaitingForBoards ? "is-rush-setup" : ""} ${remoteHighlights.length ? "has-remote-action" : ""}`}><span>{rushWaitingForBoards ? (language === "es" ? "Preparación de Ráfaga" : "Rush setup") : rushPreviewActive ? t("memoryPreview") : isMyTurn ? t("yourTurn") : `${currentPlayer?.profile?.display_name || t("player")} ${t("isPlaying")}`}</span><small>{rushWaitingForBoards ? (language === "es" ? "Ajusta el tamaño del tablero y marca cuando esté listo." : "Adjust the board size and mark it ready.") : rushPreviewActive ? t("previewEnds") : remoteHighlights.length ? (language === "es" ? "Sus cartas están marcadas con un brillo numerado" : "Their cards are marked with a numbered glow") : room.turn_state === "resolving" ? t("checkingPair") : isMyTurn ? t("chooseTwo") : t("liveUpdates")}</small></div>
        {(remoteHighlights.length > 0 || remoteHistory.length > 0) &&
          <div className={`remote-reveal-notice ${remotePairHold.length === 2 ? "is-holding-pair" : ""}`} role="status"><span className="remote-reveal-icon"><Icon name="wifi" /></span><div><strong>{remotePairHold.length === 2 ? (language === "es" ? "Par del oponente visible" : "Opponent pair held open") : (language === "es" ? "Rastro de jugadas del oponente" : "Opponent pick trail")}</strong><small>{remotePairHold.length === 2 ? (language === "es" ? "Ambas cartas permanecerán abiertas y brillando por unos segundos." : "Both cards will remain face-up and glowing for a few seconds.") : (language === "es" ? "Azul brillante: selección actual. Dorado: selecciones recientes." : "Bright blue: current picks. Gold: recent picks from consecutive turns.")}</small></div><span className="remote-reveal-count">{remoteHighlights.length}/2</span></div>}
        <div className={`player-board players-${players.length}`}>{players.map((player) => {
          const playerName = player.profile?.display_name || `${t("player")} ${player.seat_index + 1}`;
          return <div key={player.id} className={`player-card ${player.seat_index === room.current_player_index && room.status === "playing" ? "is-current" : ""}`}>
            <div className="player-identity">
              <span className="player-avatar">
                {player.profile?.avatar_url ? <img src={player.profile.avatar_url} alt="" /> : playerName.charAt(0)}
              </span>
              <div>
                <span className="player-name" title={playerName}>{playerName}
                </span>
                <span className="presence-label">
                  <i className={onlineUserIds.includes(player.user_id) ? "online" : ""} />{onlineUserIds.includes(player.user_id) ? t("online") : t("away")}
                </span>
              </div>
            </div>
            <strong className="player-score">{player.score}
              <small>{t("points")}</small>
            </strong>
          </div>;
        })}
        </div>
        <DeckZoomControls level={deckZoom} onChange={setDeckZoom} />
        {rushWaitingForBoards && <section className="rush-adjust-panel online-rush-adjust" role="status"><span className="rush-adjust-icon"><Icon name="cards" /></span><div><strong>{language === "es" ? "Ajusta tu tablero" : "Adjust your board"}</strong><small>{me?.rush_board_ready ? (language === "es" ? `Listo. Esperando a lxs demás (${players.filter((player) => player.rush_board_ready).length}/${players.length}).` : `Ready. Waiting for everyone else (${players.filter((player) => player.rush_board_ready).length}/${players.length}).`) : (language === "es" ? `Usa el zoom y confirma. Tendrán ${rushPreviewDuration} segundos para memorizar cuando todxs estén listxs.` : `Use zoom, then confirm. Everyone gets ${rushPreviewDuration} seconds to memorize once ready.`)}</small></div><button type="button" disabled={Boolean(me?.rush_board_ready)} onClick={() => perform(async () => { await setRushBoardReady(room.id); await refresh(); })}><Icon name="check" />{me?.rush_board_ready ? (language === "es" ? "Tablero listo" : "Board ready") : (language === "es" ? "Marcar listo" : "Mark adjusted")}</button></section>}
        <div className={`card-grid zoomable-card-grid grid-${room.pair_count} ${showEndgameHint ? "is-endgame-hint" : ""} ${remoteHighlights.length || remoteHistory.length ? "has-remote-reveal" : ""}`} style={{ "--mobile-card-width": `${MOBILE_CARD_WIDTHS[deckZoom]}px` } as CSSProperties}>{room.deck.map((matchId, index) => {
          const shown = rushPreviewActive || optimisticFlips.includes(index) || room.flipped_indices.includes(index) || room.matched_pair_ids.includes(matchId) || remotePairHold.includes(index);
          const matched = room.matched_pair_ids.includes(matchId);
          const remotePickOrder = remoteHighlights.indexOf(index) + 1;
          const isRecentRemotePick = remotePickOrder === 0 && remoteHistory.includes(index);
          const isHeldRemotePick = remotePairHold.includes(index);
          const cardCategory = getCardCategory(matchId);
          return (
            <button
              key={index}
              type="button"
              data-sound="custom"
              className={`memory-card category-${cardCategory.id} ${shown ? "is-flipped" : ""} ${matched ? "is-matched" : ""} ${remotePickOrder ? "is-remote-reveal" : ""} ${isRecentRemotePick ? "is-remote-history" : ""} ${isHeldRemotePick ? "is-remote-pair-hold" : ""}`}
              disabled={!isMyTurn || shown || pendingFlipIndex !== null || room.turn_state !== "ready" || rushWaitingForBoards || rushPreviewActive}
              onClick={() => void handleCardFlip(index, matchId)}
            >
              {/* {remotePickOrder > 0 &&
                <span className="remote-pick-badge">
                  <Icon name="wifi" />{remotePickOrder}
                </span>
              } */}
              {isRecentRemotePick && <span className="remote-history-badge">
                <Icon name="clock" />
              </span>}<span className="card-inner">
                <span className="card-face card-back">
                  <img src={cardCategory.backImage} alt="" />
                </span>
                <span className="card-face card-front">
                  <img src={getCardImage(matchId)} alt="" />
                  {matched && <span className="match-mark">
                    <Icon name="check" />
                  </span>}
                </span>
              </span>
            </button>
          )
        })}</div>
        {actionError && <div className="online-error" role="alert">{actionError}</div>}
      </section>
      {room.status === "finished" && showLeaderboard && <LeaderboardOverlay mode={room.mode} modeName={mode?.name || room.mode} fallbackEntries={players.map((player) => ({ userId: player.user_id, displayName: player.profile?.display_name || `${t("player")} ${player.seat_index + 1}`, avatarUrl: player.profile?.avatar_url || null, score: player.score, pairs: player.score, moves: room.moves, durationSeconds: elapsed }))} onDone={() => setShowLeaderboard(false)} />}
      {room.status === "finished" && !showLeaderboard && <div className="modal-backdrop match-complete-backdrop">{Boolean(user?.id && room.winner_ids.includes(user.id)) && <Confetti />}<section className="win-dialog online-result-dialog">
        <div className="result-heading"><div className="trophy"><Icon name="trophy" /></div><div><span className="result-mode">{t("onlineComplete")}</span><h2>{winnerNames.length ? `${winnerNames.join(" & ")} ${t("wins")}` : t("gameOver")}</h2></div></div>
        <div className="result-player-list">{players.map((player) => { const playerName = player.profile?.display_name || `${t("player")} ${player.seat_index + 1}`; return <div className={room.winner_ids.includes(player.user_id) ? "is-winner" : ""} key={player.id}><span className="result-player-avatar">{player.profile?.avatar_url ? <img src={player.profile.avatar_url} alt="" /> : playerName.charAt(0)}</span><span><strong>{playerName}</strong><small>{room.winner_ids.includes(player.user_id) ? (language === "es" ? "Ganadorx" : "Winner") : (language === "es" ? "Participante" : "Player")}</small></span><b>{player.score}<small>{t("points")}</small></b></div> })}</div>
        <div className="result-stat-grid"><div><Icon name="trophy" /><span>{language === "es" ? "Puntuación" : "Score"}</span><strong>{players.reduce((total, player) => total + player.score, 0)}</strong></div><div><Icon name="cards" /><span>{t("pairs")}</span><strong>{room.matched_pair_ids.length}/{room.pair_count}</strong></div><div><Icon name="clock" /><span>{t("time")}</span><strong>{formatGameTime(elapsed)}</strong></div></div>
        <div className="result-room-code"><span><small>{t("roomCode")}</small><strong>{room.code}</strong></span><button type="button" className={copiedCode ? "is-copied" : ""} onClick={() => void copyRoomCode()}>{copiedCode ? (language === "es" ? "¡Copiado!" : "Copied!") : t("copyCode")}</button></div>
        {user?.id === room.host_id && !me?.rematch_ready && <section className="rematch-config"><header><strong>{language === "es" ? "Configura la revancha" : "Configure rematch"}</strong><small>{language === "es" ? "Puedes cambiar el modo y las categorías antes de votar." : "Change the mode and categories before voting."}</small></header><label>{language === "es" ? "Modo" : "Mode"}<select value={rematchMode} onChange={(event) => setRematchMode(event.target.value as typeof rematchMode)}>{getGameModes(language).map((option) => <option value={option.id} key={option.id}>{option.name}</option>)}</select></label><div className="rematch-category-options">{PLAYABLE_CATEGORIES.map((category) => { const selected = rematchCategories.includes(category.id); const label = getCategoryLabel(category.id, language); return <button type="button" className={selected ? "is-selected" : ""} style={{ "--category-color": category.color } as CSSProperties} aria-label={label} title={label} aria-pressed={selected} key={category.id} onClick={() => setRematchCategories((current) => selected ? current.filter((id) => id !== category.id) : [...current, category.id])}><CategoryArtwork category={category.id} /></button> })}</div><small className="rematch-deck-size">{getSelectedPairCount(rematchCategories)} {t("pairs")}</small></section>}
        <div className="rematch-status"><strong>{language === "es" ? "Votación para revancha" : "Rematch vote"}</strong><span>{rematchVotes}/{players.length}</span><div><i style={{ width: `${players.length ? rematchVotes / players.length * 100 : 0}%` }} /></div></div>
        {actionError && <div className="online-error" role="alert">{actionError}</div>}
        <div className="result-actions"><button type="button" className="secondary-result-button" onClick={leave}>{language === "es" ? "Salir de la sala" : "Leave room"}</button><button type="button" className="play-again-button" disabled={Boolean(me?.rematch_ready) || (user?.id === room.host_id && rematchCategories.length === 0)} onClick={voteForRematch}>{me?.rematch_ready ? (language === "es" ? "Esperando jugadores…" : "Waiting for players…") : (language === "es" ? "Jugar revancha" : "Play rematch")}</button></div>
      </section></div>}
      <CardArtPreview image={artPreview} onClose={closeArtPreview} context={remotePreviewContext} remote={Boolean(remotePreviewContext)} />
      <ConfirmDialog open={confirmQuit} onCancel={() => setConfirmQuit(false)} onConfirm={() => { setConfirmQuit(false); void leave(); }} />
    </main>
  );
}
