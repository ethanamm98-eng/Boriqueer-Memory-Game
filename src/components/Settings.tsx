import { useEffect, useState } from "react";
import { useAudio } from "../audio/AudioProvider";
import { useLanguage } from "../context/LanguageContext";
import Icon from "./Icon";
import { useAccessibility } from "../context/AccessibilityContext";

export default function Settings() {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<(Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }) | null>(null);
  const { settings: accessibility, update: updateAccessibility, reset: resetAccessibility } = useAccessibility();
  const {
    settings,
    setMusicEnabled,
    setEffectsEnabled,
    setMusicVolume,
    setEffectsVolume,
    playEffect,
  } = useAudio();

  const accessibilityOptions = [
    {
      key: "reducedMotion",
      label: language === "es" ? "Reducir movimiento" : "Reduce motion",
      description: language === "es" ? "Minimiza animaciones y transiciones." : "Minimize animations and transitions.",
      icon: "/accessibility/fast-forward.svg",
    },
    {
      key: "highContrast",
      label: language === "es" ? "Contraste alto" : "High contrast",
      description: language === "es" ? "Refuerza bordes, enfoque y legibilidad." : "Strengthen borders, focus and readability.",
      icon: "/accessibility/contrast.svg",
    },
    {
      key: "largeText",
      label: language === "es" ? "Texto más grande" : "Larger text",
      description: language === "es" ? "Aumenta el tamaño del texto de la interfaz." : "Increase the interface text size.",
      icon: "/accessibility/text-height.svg",
    },
    {
      key: "colorPatterns",
      label: language === "es" ? "Patrones por categoría" : "Category patterns",
      description: language === "es" ? "Añade patrones para distinguir categorías." : "Add patterns to distinguish categories.",
      icon: "/accessibility/select-all.svg",
    },
    {
      key: "disableCardPreview",
      label: language === "es" ? "Desactivar ampliación" : "Disable card expansion",
      description: language === "es" ? "Evita que el arte ocupe toda la pantalla." : "Prevent card art from filling the screen.",
      icon: "/accessibility/expand.svg",
    },
    {
      key: "longerCardPreview",
      label: language === "es" ? "Ampliación más larga" : "Longer card preview",
      description: language === "es" ? "Mantiene el arte ampliado por más tiempo." : "Keep expanded card art visible longer.",
      icon: "/accessibility/time-plus.svg",
    },
  ] as const;

  const toggleAccessibility = (key: typeof accessibilityOptions[number]["key"]) => {
    const nextValue = !accessibility[key];
    updateAccessibility(key, nextValue);

    // These choices describe opposite preview behaviours and should never
    // remain enabled at the same time.
    if (key === "disableCardPreview" && nextValue) {
      updateAccessibility("longerCardPreview", false);
    }
    if (key === "longerCardPreview" && nextValue) {
      updateAccessibility("disableCardPreview", false);
    }
  };

  useEffect(() => {
    const capture = (event: Event) => { event.preventDefault(); setInstallPrompt(event as typeof installPrompt); };
    window.addEventListener("beforeinstallprompt", capture);
    const closeAfterLogout = () => setOpen(false);
    window.addEventListener("boricuir:logged-out", closeAfterLogout);
    return () => {
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("boricuir:logged-out", closeAfterLogout);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="settings-button"
        onClick={() => setOpen(true)}
        aria-label={t("settings")}
        aria-haspopup="dialog"
      >
        <Icon name="settings" />
        <span>{t("settings")}</span>
      </button>

      {open && (
        <div className="settings-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}>
          <section className="settings-dialog" role="dialog" aria-modal="true" aria-labelledby="settings-title">
            <header className="settings-header">
              <div>
                <span className="settings-kicker">{t("gamePreferences")}</span>
                <h2 id="settings-title">{t("settings")}</h2>
              </div>
              <button type="button" className="settings-close" onClick={() => setOpen(false)} aria-label={t("close")}>×</button>
            </header>

            <section className="settings-section" aria-labelledby="audio-settings-title">
              <div className="settings-section-heading">
                <span className="settings-section-icon"><Icon name="audio" /></span>
                <div><h3 id="audio-settings-title">{t("audioSettings")}</h3><p>{t("audioSettingsHelp")}</p></div>
              </div>
              <div className="settings-section-content">
                <div className="settings-option">
                  <div className="settings-option-copy">
                    <span className="settings-option-icon"><Icon name="music" /></span>
                    <div><strong>{t("backgroundMusic")}</strong><small>{t("musicHelp")}</small></div>
                  </div>
                  <button
                    type="button"
                    className={`toggle-switch ${settings.musicEnabled ? "is-on" : ""}`}
                    onClick={() => setMusicEnabled(!settings.musicEnabled)}
                    aria-pressed={settings.musicEnabled}
                    aria-label={`${settings.musicEnabled ? "Disable" : "Enable"} background music`}
                  ><span /></button>
                </div>

                <label className={`volume-control ${!settings.musicEnabled ? "is-disabled" : ""}`}>
                  <span><strong>{t("musicVolume")}</strong><b>{Math.round(settings.musicVolume * 100)}%</b></span>
                  <input type="range" min="0" max="1" step="0.05" value={settings.musicVolume}
                    disabled={!settings.musicEnabled} onChange={(event) => setMusicVolume(Number(event.target.value))} />
                </label>

                <div className="settings-separator" />

                <div className="settings-option">
                  <div className="settings-option-copy">
                    <span className="settings-option-icon"><Icon name="volume" /></span>
                    <div><strong>{t("soundEffects")}</strong><small>{t("effectsHelp")}</small></div>
                  </div>
                  <button
                    type="button"
                    className={`toggle-switch ${settings.effectsEnabled ? "is-on" : ""}`}
                    onClick={() => setEffectsEnabled(!settings.effectsEnabled)}
                    aria-pressed={settings.effectsEnabled}
                    aria-label={`${settings.effectsEnabled ? "Disable" : "Enable"} sound effects`}
                  ><span /></button>
                </div>

                <label className={`volume-control ${!settings.effectsEnabled ? "is-disabled" : ""}`}>
                  <span><strong>{t("effectsVolume")}</strong><b>{Math.round(settings.effectsVolume * 100)}%</b></span>
                  <input type="range" min="0" max="1" step="0.05" value={settings.effectsVolume}
                    disabled={!settings.effectsEnabled} onChange={(event) => setEffectsVolume(Number(event.target.value))} />
                </label>

                <button type="button" className="test-sound-button" disabled={!settings.effectsEnabled}
                  data-sound="custom" onClick={() => playEffect("match")}><Icon name="play" /> {t("testSound")}</button>
              </div>
            </section>
            <section className="settings-section" aria-labelledby="language-settings-title">
              <div className="settings-section-heading">
                <span className="settings-section-icon"><Icon name="globe" /></span>
                <div><h3 id="language-settings-title">{t("languageSettings")}</h3><p>{t("languageHelp")}</p></div>
              </div>
              <div className="settings-section-content">
                <div className="settings-language"><div><strong>{t("language")}</strong><small>English / Español</small></div><div className="language-switch" aria-label={t("language")}><button type="button" className={language === "en" ? "is-active" : ""} onClick={() => setLanguage("en")}>EN</button><button type="button" className={language === "es" ? "is-active" : ""} onClick={() => setLanguage("es")}>ES</button></div></div>
              </div>
            </section>
            <section className="settings-section" aria-labelledby="accessibility-settings-title">
              <div className="settings-section-heading">
                <span className="settings-section-icon"><Icon name="user" /></span>
                <div><h3 id="accessibility-settings-title">{language === "es" ? "Accesibilidad" : "Accessibility"}</h3><p>{language === "es" ? "Adapta la experiencia visual y el ritmo del juego." : "Adapt the visuals and pace to your needs."}</p></div>
              </div>
              <div className="settings-section-content accessibility-options">
                {accessibilityOptions.map(({ key, label, description, icon }) => (
                  <div className={`settings-option accessibility-option ${accessibility[key] ? "is-enabled" : ""}`} key={key}>
                    <div className="settings-option-copy">
                      <span className="accessibility-option-icon" aria-hidden="true">
                        <img src={icon} alt="" />
                      </span>
                      <div>
                        <strong>{label}</strong>
                        <small>{description}</small>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`toggle-switch ${accessibility[key] ? "is-on" : ""}`}
                      aria-pressed={accessibility[key]}
                      aria-label={`${label}: ${accessibility[key] ? (language === "es" ? "activado" : "on") : (language === "es" ? "desactivado" : "off")}`}
                      onClick={() => toggleAccessibility(key)}
                    >
                      <span />
                    </button>
                  </div>
                ))}
                <button type="button" className="test-sound-button" onClick={resetAccessibility}>{language === "es" ? "Restablecer accesibilidad" : "Reset accessibility"}</button>
              </div>
            </section>
            {/* <section className="settings-section" aria-labelledby="install-settings-title">
              <div className="settings-section-heading">
                <span className="settings-section-icon"><Icon name="plus" /></span>
                <div>
                  <h3 id="install-settings-title">{language === "es" ? "Instalar aplicación" : "Install app"}</h3>
                  <p>{language === "es" ? "Juega en pantalla completa y conserva recursos para uso sin conexión." : "Play full-screen and keep game resources available offline."}</p>
                </div>
              </div>
              <div className="settings-section-content"><button type="button" className="install-app-button" disabled={!installPrompt} onClick={() => { if (!installPrompt) return; void installPrompt.prompt().then(() => installPrompt.userChoice).then(() => setInstallPrompt(null)); }}><Icon name="plus" />{installPrompt ? (language === "es" ? "Instalar Boricuir Memory" : "Install Boricuir Memory") : (language === "es" ? "Usa ‘Añadir a pantalla de inicio’ en tu navegador" : "Use ‘Add to Home Screen’ in your browser")}</button></div>
            </section> */}
          </section>
        </div>
      )}
    </>
  );
}
