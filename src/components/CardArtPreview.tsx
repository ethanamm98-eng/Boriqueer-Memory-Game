import { useEffect } from "react";
import { useLanguage } from "../context/LanguageContext";
import { useAccessibility } from "../context/AccessibilityContext";

type CardArtPreviewProps = {
  image: string | null;
  onClose: () => void;
  context?: string | null;
  remote?: boolean;
};

export default function CardArtPreview({ image, onClose, context, remote = false }: CardArtPreviewProps) {
  const { t } = useLanguage();
  const { settings } = useAccessibility();
  useEffect(() => {
    if (!image) return;
    const baseDuration = remote ? 1050 : 950;
    const timer = window.setTimeout(onClose, settings.longerCardPreview ? baseDuration * 2 : baseDuration);
    return () => window.clearTimeout(timer);
  }, [image, onClose, remote, settings.longerCardPreview]);

  if (!image) return null;

  return (
    <div className={`card-art-preview${remote ? " is-remote" : ""}`} role="dialog" aria-modal="true" aria-label={t("cardRevealed")} onClick={onClose}>
      <div className="card-art-aura" />
      <div className="card-art-preview-inner">
        <span className="card-art-label">{context || t("cardRevealed")}</span>
        <img src={image} alt={t("enlargedArt")} />
        <small>{t("tapReturn")}</small>
      </div>
    </div>
  );
}
