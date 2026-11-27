import { useLanguage } from "../context/LanguageContext";
import Icon from "./Icon";
import { getCardImage } from "../data/cardCategories";

export default function AppFooter() {
  const { language } = useLanguage();
  const spanish = language === "es";

  return (
    <footer className="app-footer">
      <div className="footer-inner">
        <a className="footer-creator" href="https://www.sexkul.com" target="_blank" rel="noreferrer" aria-label={spanish ? "Visitar Sexkúl" : "Visit Sexkúl"}>
          <img src={getCardImage(11)} alt="Sexkúl" />
          <div>
            <small>{spanish ? "Juego por" : "Game by"}</small>
            <strong>Sexkúl</strong>
          </div>
        </a>

        <nav className="footer-contact" aria-label={spanish ? "Contacto del creador" : "Creator contact"}>
          <a href="mailto:sexed.mitchell@gmail.com"><Icon name="mail" /> sexed.mitchell@gmail.com</a>
          <a href="https://instagram.com/sexkul.mr" target="_blank" rel="noreferrer"><Icon name="instagram" /> @sexkúl.mr</a>
        </nav>

        <nav className="footer-legal" aria-label={spanish ? "Información legal" : "Legal information"}>
          <a href="#privacy">{spanish ? "Privacidad" : "Privacy"}</a>
          <a href="#terms">{spanish ? "Términos" : "Terms"}</a>
        </nav>

        <a className="footer-studio" href="https://ethan-market.com" target="_blank" rel="noreferrer">
          <span>{spanish ? "Sitio web por" : "Website by"}</span>
          <strong>EA Market <Icon name="external" /></strong>
        </a>
      </div>
    </footer>
  );
}
