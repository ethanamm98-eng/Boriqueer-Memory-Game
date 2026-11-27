import { useEffect, useState, type CSSProperties } from "react";
import { getGameModes } from "../data/gameModes";
import type { BotDifficulty, GameConfig, GameModeId, PlayableCardCategoryId } from "../types";
import { ALL_CATEGORY_IDS, CARD_CATEGORIES, getCategoriesLabel, getCategory, getCardImage, getCategoryLabel, getSelectedPairCount, PLAYABLE_CATEGORIES, TOTAL_CARD_PAIRS } from "../data/cardCategories";
import { useAudio } from "../audio/AudioProvider";
import { useLanguage } from "../context/LanguageContext";
import Icon from "./Icon";
import CategoryArtwork from "./CategoryArtwork";
import { randomInt, shuffle } from "../lib/random";
type Props = {
  config: GameConfig;
  onChange: (value: GameConfig) => void;
  onStart: () => void;
  onOnline: () => void;
  onLibrary: () => void;
  resumableRoomId: string | null;
  onResumeRoom: (roomId: string) => void;
};
type PlayType = "local" | "online";
export default function HomeScreen({
  config,
  onChange,
  onStart,
  onOnline,
  onLibrary,
  resumableRoomId,
  onResumeRoom,
}: Props) {
  const { language, t } = useLanguage();
  const { playEffect, startMusic } = useAudio();
  const modes = getGameModes(language);
  const selectedMode = modes.find((mode) => mode.id === config.mode)!;
  const [playType, setPlayType] = useState<PlayType>("local");
  const [mobileStep, setMobileStep] = useState(1);
  const [categoryError, setCategoryError] = useState(false);
  const hasCategories = config.categories.length > 0;
  const update = <K extends keyof GameConfig>(key: K, value: GameConfig[K]) =>
    onChange({ ...config, [key]: value });
  useEffect(() => {
    if (config.playerCount !== 1) onChange({ ...config, playerCount: 1 });
  }, [config, onChange]);
  const play = () => {
    if (!hasCategories) {
      setCategoryError(true);
      setMobileStep(2);
      return;
    }
    if (playType === "local") {
      startMusic();
      playEffect("start");
      onStart();
    } else {
      onOnline();
    }
  };
  const playRandomGame = () => {
    const shuffledCategories = shuffle(ALL_CATEGORY_IDS);
    const categoryCount = randomInt(shuffledCategories.length) + 1;
    const categories = shuffledCategories.slice(0, categoryCount);
    const difficulties: BotDifficulty[] = ["easy", "medium", "hard"];
    const randomConfig: GameConfig = {
      ...config,
      mode: modes[randomInt(modes.length)].id,
      pairCount: getSelectedPairCount(categories),
      playerCount: 1,
      onlinePlayerCount: [2, 3, 4][randomInt(3)],
      botCount: randomInt(3) + 1,
      botDifficulty: difficulties[randomInt(difficulties.length)],
      categories,
    };

    setCategoryError(false);
    onChange(randomConfig);
    window.setTimeout(() => {
      if (playType === "local") {
        startMusic();
        playEffect("start");
        onStart();
      } else {
        onOnline();
      }
    }, 0);
  };
  const es = language === "es";
  const goToMobileStep = (target: number) => {
    if (target > 2 && !hasCategories) {
      setCategoryError(true);
      setMobileStep(2);
      return;
    }
    setMobileStep(Math.min(4, Math.max(1, target)));
  };
  const nav = (step: number) => (
    <div className="mobile-step-nav">
      <div className="mobile-step-indicators" aria-label={es ? "Pasos de configuración" : "Setup steps"}>
        {[1, 2, 3, 4].map((item) => <button type="button" key={item} className={`${item === step ? "is-active" : ""} ${item < step ? "is-complete" : ""}`} aria-current={item === step ? "step" : undefined} aria-label={`${es ? "Paso" : "Step"} ${item}`} onClick={() => goToMobileStep(item)}><span>{item < step ? <Icon name="check" /> : item}</span></button>)}
      </div>
      <div className="mobile-step-actions">
        {step > 1 && (
          <button type="button" onClick={() => goToMobileStep(step - 1)}>
            <Icon name="arrowLeft" />
            {es ? "Atrás" : "Back"}
          </button>
        )}
        {step < 4 && (
          <button
            type="button"
            className="next-step"
            disabled={step === 2 && !hasCategories}
            onClick={() => {
              if (step === 2 && !hasCategories) {
                setCategoryError(true);
                return;
              }
              goToMobileStep(step + 1);
            }}
          >
            {es ? "Continuar" : "Continue"}
            <Icon name="arrowRight" />
          </button>
        )}
      </div>
    </div>
  );
  const selectCategories = (categories: PlayableCardCategoryId[]) => {
    const pairCount = getSelectedPairCount(categories);
    setCategoryError(categories.length === 0);
    onChange({ ...config, categories, pairCount });
  };
  const toggleCategory = (category: PlayableCardCategoryId) => {
    const selected = config.categories.includes(category);
    selectCategories(selected ? config.categories.filter((id) => id !== category) : [...config.categories, category]);
  };
  return (
    <main className="home-shell">
      <div className="home-orb home-orb-one" />
      <div className="home-orb home-orb-two" />
      <section className="home-wrap">
        <header className="home-header">
          <div className="home-header-actions">
            {/* <div className="deck-count">
              <span>{TOTAL_CARD_PAIRS}</span> {t("uniquePairs")}
            </div> */}
            {/* Desktop button */}
            {/* <button
              type="button"
              className="quick-join-button"
              onClick={onOnline}
            >
              <Icon name="login" />
              <span>
                <small>{t("quickAction")}</small>
                <strong>{t("joinPrivateRoom")}</strong>
              </span>
            </button> */}
          </div>
        </header>
        <section className="home-hero">
          <div className="hero-copy">
            <div className="hero-kicker">{t("heroKicker")}</div>
            <h1>
              {t("heroTitle1")}
              <br />
              <em>{t("heroTitle2")}</em>
            </h1>
            <p>{t("heroText")}</p>

            {/* Mobile button */}
            <div className={`home-quick-actions ${resumableRoomId ? "has-active-room" : ""}`}>
              <button type="button" className="mobile-quick-join-button" onClick={onOnline}>
                <img className="join-room-icon" src="/images/join.svg" alt="" aria-hidden="true" />
                <span><small>{t("quickAction")}</small><strong>{t("joinPrivateRoom")}</strong></span>
              </button>
              {resumableRoomId && <button type="button" className="resume-room-button" onClick={() => onResumeRoom(resumableRoomId)}>
                <Icon name="cards" />
                <span><small>{es ? "Partida activa" : "Active match"}</small><strong>{es ? "Continuar partida" : "Resume game"}</strong></span>
              </button>}
            </div>
          </div>
          <div className="hero-card-stack" aria-hidden="true">
            <div className="stack-card stack-card-back">
              <img src={getCategory("puerto-rico").backImage} alt="" />
            </div>
            <div className="stack-card stack-card-middle">
              {/* 21 */}
              <img src={getCardImage(21)} alt="" />
            </div>
            <div className="stack-card stack-card-front">
              {/* 28 */}
              <img src={getCardImage(28)} alt="" />
            </div>

            <div className="deck-count">
              <span>{TOTAL_CARD_PAIRS}</span> {t("uniquePairs")}
            </div>
          </div>
        </section>
        <section
          className={`setup-section wizard-section ${mobileStep === 1 ? "is-mobile-active" : ""
            }`}
        >
          <div className="section-heading">
            <div>
              <span className="step-number">01</span>
              <h2>{t("chooseMode")}</h2>
            </div>
            <p>{t("modeHelp")}</p>
          </div>
          <div className="mode-grid">
            {modes.map((mode) => {
              const active = config.mode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  className={`mode-card accent-${mode.accent} ${active ? "is-selected" : ""
                    }`}
                  onClick={() => update("mode", mode.id as GameModeId)}
                  aria-pressed={active}
                >
                  {mode.featured && (
                    <span className="popular-badge">{t("popular")}</span>
                  )}
                  <span className="mode-icon">
                    <Icon name={mode.icon} />
                  </span>
                  <span className="mode-name">{mode.name}</span>
                  <span className="mode-description">{mode.description}</span>
                  <span className="mode-rule">{mode.rule}</span>
                  <span className="mode-check">
                    <Icon name="check" />
                  </span>
                </button>
              );
            })}
          </div>
          {nav(1)}
        </section>
        <section
          className={`category-section setup-section wizard-section ${mobileStep === 2 ? "is-mobile-active" : ""
            }`}
        >
          <div className="section-heading">
            <div><span className="step-number">02</span><h2>{es ? "Elige una o más categorías" : "Choose one or more categories"}</h2></div>
            <p>{es ? "Combina cualquier cantidad de categorías. El tablero se ajustará automáticamente." : "Combine any number of categories. The board adjusts automatically."}</p>
          </div>
          <div className="category-grid">
            {CARD_CATEGORIES?.map((category) => {
              const isAll = category.id === "all";
              const active = isAll ? config.categories.length === PLAYABLE_CATEGORIES.length : config.categories.includes(category.id as PlayableCardCategoryId);
              return (
                <button key={category.id} type="button" className={`${active ? "is-selected" : ""} category-${category.accent}`}
                  style={{ "--category-color": category.color } as CSSProperties} onClick={() => {
                    if (isAll) selectCategories(active ? [] : [...ALL_CATEGORY_IDS]);
                    else toggleCategory(category.id as PlayableCardCategoryId);
                  }} aria-pressed={active}>
                  <span className="category-artwork-wrap">
                    <CategoryArtwork category={category.id} />
                    <span className="category-check"><Icon name="check" /></span>
                  </span><span className="category-copy">
                    <strong>
                      {getCategoryLabel(category.id, language)}
                    </strong>
                    <small>{" "}{category.count} {t("pairs")}</small>
                  </span>
                </button>
              );
            })}
          </div>
          {!hasCategories &&
            <div className={`category-validation ${categoryError ? "is-emphasized" : ""}`} role="alert">
              <Icon name="categories" />
              <span>
                <strong>
                  {es ? "Selecciona al menos una categoría" : "Select at least one category"}
                </strong>
                <small>
                  {es ? "Necesitas una categoría para crear el tablero y continuar." : "A category is required to build the board and continue."}
                </small>
              </span>
            </div>
          }
          {nav(2)}
        </section>
        <section
          className={`play-type-panel wizard-section ${mobileStep === 3 ? "is-mobile-active" : ""
            }`}
        >
          <div className="section-heading compact">
            <div>
              <span className="step-number">03</span>
              <h2>
                {es ? "¿Cómo quieres jugar?" : "How would you like to play?"}
              </h2>
            </div>
          </div>
          <div className="play-type-grid">
            <button
              type="button"
              className={playType === "local" ? "is-active" : ""}
              onClick={() => setPlayType("local")}
            >
              <Icon name="user" />
              <span>
                <strong>{t("playLocally")}</strong>
                <small>
                  {es
                    ? "Tú contra bots en este dispositivo"
                    : "You versus bots on this device"}
                </small>
              </span>
            </button>
            <button
              type="button"
              className={playType === "online" ? "is-active" : ""}
              onClick={() => setPlayType("online")}
            >
              <Icon name="wifi" />
              <span>
                <strong>{t("playOnline")}</strong>
                <small>
                  {es
                    ? "Personas reales en distintos dispositivos"
                    : "Real players on separate devices"}
                </small>
              </span>
            </button>
          </div>
          {nav(3)}
        </section>
        {playType === "local" ? (
          <section
            className={`bot-setup-panel wizard-section ${mobileStep === 4 ? "is-mobile-active" : ""
              }`}
          >
            <div className="section-heading compact">
              <div>
                <span className="step-number">04</span>
                <h2>{t("localOpponents")}</h2>
              </div>
              <p>{t("localHelp")}</p>
            </div>
            <div className="bot-settings-grid">
              <div>
                <label className="bot-setting-label">{t("numberBots")}</label>
                <div className="bot-count-control">
                  {[1, 2, 3].map((count) => (
                    <button
                      key={count}
                      type="button"
                      className={config.botCount === count ? "is-active" : ""}
                      onClick={() => update("botCount", count)}
                    >
                      <strong>{count}</strong>
                      <span>{count === 1 ? t("bot") : t("bots")}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="bot-setting-label">
                  {t("botDifficulty")}
                </label>
                <div className="bot-difficulty-control">
                  {(["easy", "medium", "hard"] as BotDifficulty[]).map(
                    (level) => (
                      <button
                        key={level}
                        type="button"
                        className={
                          config.botDifficulty === level ? "is-active" : ""
                        }
                        onClick={() => update("botDifficulty", level)}
                      >
                        <span>
                          <Icon
                            name={
                              level === "easy"
                                ? "leaf"
                                : level === "medium"
                                  ? "zap"
                                  : "flame"
                            }
                          />
                        </span>
                        <strong>{t(level)}</strong>
                        <small>
                          {level === "easy"
                            ? t("mostlyRandom")
                            : level === "medium"
                              ? t("remembersSome")
                              : t("sharpMemory")}
                        </small>
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
            {nav(4)}
          </section>
        ) : (
          <section
            className={`online-opponents-panel wizard-section ${mobileStep === 4 ? "is-mobile-active" : ""
              }`}
          >
            <div className="section-heading compact">
              <div>
                <span className="step-number">04</span>
                <h2>{t("onlineOpponents")}</h2>
              </div>
              <p>{t("onlineHelp")}</p>
            </div>
            <div className="online-player-picker">
              <label>{t("onlinePlayers")}</label>
              <div className="segmented-control">
                {[2, 3, 4].map((count) => (
                  <button
                    key={count}
                    type="button"
                    className={
                      config.onlinePlayerCount === count ? "is-active" : ""
                    }
                    onClick={() => update("onlinePlayerCount", count)}
                  >
                    <strong>{count}</strong>
                    <span>{t("players")}</span>
                  </button>
                ))}
              </div>
            </div>
            {nav(4)}
          </section>
        )}
        <footer
          className={`start-bar ${mobileStep === 4 ? "is-mobile-active" : ""}`}
        >
          <div className="start-summary">
            <span
              className={`mode-icon accent-${selectedMode.accent}`}
            >
              <Icon name={selectedMode.icon} />
            </span>
            <div>
              <small>{t("selectedGame")}</small>
              <strong>{selectedMode.name}</strong>
            </div>
            <div className="summary-stat">
              <small>{t("cards")}</small>
              <strong>{config.pairCount * 2}</strong>
            </div>
            <div className="summary-stat category-summary"><small>{es ? "Categorías" : "Categories"}</small><strong>{getCategoriesLabel(config.categories, language)}</strong></div>
          </div>
          <div className="start-buttons">
            {/* Don't delete but commnet for now */}
            {/* <button
              className="random-game-button"
              type="button"
              onClick={playRandomGame}
            >
              <Icon name="random" />
              {es ? "Juego al azar" : "Random game"}
            </button> */}
            <button
              className={"start-game-button"}
              type="button"
              onClick={play}
              disabled={!hasCategories}
              aria-disabled={!hasCategories}
            >
              <Icon name="play" />

              {playType === "online" ? t("playOnline") : t("playLocally")}
            </button>
          </div>
        </footer>
        <button
          type="button"
          className="open-library-button"
          onClick={onLibrary}
        >
          <Icon name="library" />

          <span>
            <strong>
              {es
                ? "Explorar biblioteca de cartas"
                : "Explore the card library"}
            </strong>
            <small>
              {es
                ? `Mira las ${TOTAL_CARD_PAIRS} ilustraciones una por una`
                : `View all ${TOTAL_CARD_PAIRS} illustrations one by one`}
            </small>
          </span>
          <Icon name="arrowRight" />
        </button>
      </section>
    </main>
  );
}
