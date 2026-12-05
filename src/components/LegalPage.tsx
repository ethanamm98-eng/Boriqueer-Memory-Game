import { useLanguage } from "../context/LanguageContext";
import type { ReactNode } from "react";
import Icon from "./Icon";

type LegalPageType = "privacy" | "terms";

type Props = {
  type: LegalPageType;
  onBack: () => void;
};

const EFFECTIVE_EN = "November 23, 2026";
const EFFECTIVE_ES = "23 de noviembre de 2026";

export default function LegalPage({ type, onBack }: Props) {
  const { language } = useLanguage();
  const es = language === "es";
  const privacy = type === "privacy";
  const otherHref = privacy ? "#terms" : "#privacy";
  const otherLabel = privacy
    ? (es ? "Ver Términos de Uso" : "View Terms of Use")
    : (es ? "Ver Política de Privacidad" : "View Privacy Policy");

  return (
    <main className="legal-shell">
      <article className="legal-page">
        <div className="legal-toolbar">
          <button type="button" onClick={onBack} className="legal-back">
            <Icon name="arrowLeft" /> {es ? "Volver al juego" : "Back to game"}
          </button>
          <a href={otherHref} className="legal-other">{otherLabel}</a>
        </div>

        <header className="legal-hero">
          <div className="legal-brand-mark">
            <img src="/brand/boricuir-clean-brand.svg" alt="Logo" />
          </div>
          <p className="legal-kicker">Boricuir Memory · Sexkúl</p>
          <h1>{privacy ? (es ? "Política de Privacidad" : "Privacy Policy") : (es ? "Términos de Uso" : "Terms of Use")}</h1>
          <p className="legal-effective">{es ? "Vigente desde" : "Effective"}: {es ? EFFECTIVE_ES : EFFECTIVE_EN}</p>
        </header>

        {privacy ? <PrivacyContent spanish={es} /> : <TermsContent spanish={es} />}

        <footer className="legal-document-footer">
          <strong>Boricuir Memory</strong>
          <span>{es ? "Creado por Sexkúl en Puerto Rico." : "Created by Sexkúl in Puerto Rico."}</span>
          <a href="mailto:sexed.mitchell@gmail.com">sexed.mitchell@gmail.com</a>
        </footer>
      </article>
    </main>
  );
}

function PrivacyContent({ spanish: es }: { spanish: boolean }) {
  if (es) return (
    <div className="legal-content">
      <p className="legal-lead">Esta Política explica cómo Sexkúl, creador de Boricuir Memory ("Boricuir", "nosotros"), recopila, usa, comparte y protege información cuando utilizas el juego, sus cuentas y sus funciones multijugador.</p>
      <aside className="legal-summary"><strong>En breve</strong><span>Usamos la información necesaria para operar tu cuenta, partidas, progreso e invitaciones. No vendemos tu información personal.</span></aside>

      <LegalSection title="1. Alcance">
        <p>Esta Política aplica a Boricuir Memory, incluyendo el juego web, las cuentas, salas privadas, perfiles, clasificaciones, progreso, retos y correos relacionados. No controla páginas o servicios externos enlazados desde el juego.</p>
      </LegalSection>
      <LegalSection title="2. Información que recopilamos">
        <ul>
          <li><strong>Cuenta:</strong> correo electrónico, identificador de cuenta, nombre visible y estado de confirmación. Tu contraseña es procesada por nuestro proveedor de autenticación; no podemos verla.</li>
          <li><strong>Perfil:</strong> foto de perfil que decidas subir y los cambios que hagas a tu nombre visible.</li>
          <li><strong>Juego:</strong> partidas, modos, categorías, pares, puntuaciones, tiempo, victorias, logros, nivel, retos y estadísticas.</li>
          <li><strong>Multijugador:</strong> códigos y estado de sala, participantes, turnos, acciones de juego, invitaciones y eventos de reconexión.</li>
          <li><strong>Dispositivo y uso:</strong> preferencias guardadas en el navegador, como idioma, sonido y accesibilidad, además de información técnica básica necesaria para seguridad y funcionamiento.</li>
          <li><strong>Comunicaciones:</strong> dirección de la persona invitada cuando eliges enviar una invitación por correo y mensajes que nos envíes para soporte.</li>
        </ul>
      </LegalSection>
      <LegalSection title="3. Cómo usamos la información">
        <p>La usamos para crear y proteger cuentas; guardar perfiles y progreso; operar partidas locales y en línea; sincronizar salas en tiempo real; mostrar puntuaciones y logros; enviar confirmaciones, recuperación de contraseña e invitaciones solicitadas; atender soporte; prevenir abuso; corregir errores; y mejorar accesibilidad, rendimiento y experiencia.</p>
      </LegalSection>
      <LegalSection title="4. Qué ven otras personas">
        <p>En salas, partidas y clasificaciones, otras personas pueden ver tu nombre visible, foto de perfil, estado de preparación, puntuación, pares, resultados y progreso relevante. No mostramos públicamente tu correo electrónico. Evita usar como nombre o foto información que no quieras compartir con otras personas jugadoras.</p>
      </LegalSection>
      <LegalSection title="5. Proveedores y divulgación">
        <p>Podemos compartir información limitada con proveedores que trabajan para operar Boricuir, incluyendo <strong>Supabase</strong> para autenticación, base de datos, almacenamiento y funciones en tiempo real; <strong>Resend</strong> para correos transaccionales e invitaciones; y nuestro proveedor de alojamiento. También podremos divulgar información si la ley lo exige, para proteger derechos o seguridad, o en una reorganización del servicio con protecciones apropiadas. No vendemos información personal.</p>
      </LegalSection>
      <LegalSection title="6. Cookies y almacenamiento local">
        <p>Boricuir puede utilizar almacenamiento local y tecnologías similares para mantener tu sesión, preferencias, sala activa y estado del juego. Puedes borrar estos datos desde tu navegador, aunque algunas funciones podrían reiniciarse o dejar de funcionar hasta que vuelvas a iniciar sesión.</p>
      </LegalSection>
      <LegalSection title="7. Retención">
        <p>Conservamos la información mientras tu cuenta esté activa o sea necesaria para prestar el servicio, mantener registros legítimos, resolver disputas, prevenir fraude y cumplir obligaciones legales. Los datos de una sala expirada pueden eliminarse o anonimizarse. Al solicitar eliminación de cuenta, podremos conservar información mínima cuando la ley o la seguridad lo requieran.</p>
      </LegalSection>
      <LegalSection title="8. Tus opciones y derechos">
        <p>Puedes actualizar tu nombre y foto desde el perfil, cambiar preferencias desde Configuraciones y solicitar acceso, corrección o eliminación escribiendo a <a href="mailto:sexed.mitchell@gmail.com">sexed.mitchell@gmail.com</a>. Podremos verificar tu identidad antes de atender la solicitud. También puedes darte de baja de mensajes promocionales si alguna vez se ofrecen; los correos esenciales de cuenta pueden seguir siendo necesarios.</p>
      </LegalSection>
      <LegalSection title="9. Seguridad">
        <p>Aplicamos medidas técnicas y organizativas razonables, incluyendo autenticación y controles de acceso. Ningún sistema es completamente seguro. Utiliza una contraseña única, protege tus credenciales y notifícanos si sospechas acceso no autorizado.</p>
      </LegalSection>
      <LegalSection title="10. Menores">
        <p>Boricuir no está dirigido a menores de 13 años y no recopilamos intencionalmente información personal de menores de 13. Si crees que recibimos dicha información, contáctanos para revisarla y eliminarla. Personas menores de edad deben usar el servicio con autorización de su madre, padre o persona tutora cuando corresponda.</p>
      </LegalSection>
      <LegalSection title="11. Procesamiento fuera de Puerto Rico">
        <p>Nuestros proveedores pueden procesar información en Estados Unidos u otros lugares donde operan. Al usar Boricuir, entiendes que la información puede procesarse fuera de Puerto Rico, sujeta a las protecciones aplicables.</p>
      </LegalSection>
      <LegalSection title="12. Cambios y contacto">
        <p>Podemos actualizar esta Política para reflejar cambios en el juego, proveedores o requisitos legales. Publicaremos la versión revisada con su fecha de vigencia y, si el cambio es material, procuraremos avisarte dentro del servicio. Preguntas o solicitudes: <a href="mailto:sexed.mitchell@gmail.com">sexed.mitchell@gmail.com</a> o <a href="https://www.sexkul.com" target="_blank" rel="noreferrer">www.sexkul.com</a>.</p>
      </LegalSection>
    </div>
  );

  return (
    <div className="legal-content">
      <p className="legal-lead">This Policy explains how Sexkúl, creator of Boricuir Memory ("Boricuir," "we," or "us"), collects, uses, shares, and protects information when you use the game, accounts, and multiplayer features.</p>
      <aside className="legal-summary"><strong>In short</strong><span>We use the information needed to run your account, games, progress, and invitations. We do not sell your personal information.</span></aside>
      <LegalSection title="1. Scope"><p>This Policy applies to Boricuir Memory, including the web game, accounts, private rooms, profiles, leaderboards, progression, challenges, and related emails. It does not control third-party websites or services linked from the game.</p></LegalSection>
      <LegalSection title="2. Information we collect"><ul>
        <li><strong>Account:</strong> email address, account identifier, display name, and confirmation status. Your password is processed by our authentication provider; we cannot see it.</li>
        <li><strong>Profile:</strong> a profile picture you choose to upload and changes to your display name.</li>
        <li><strong>Gameplay:</strong> games, modes, categories, pairs, scores, time, wins, achievements, level, challenges, and statistics.</li>
        <li><strong>Multiplayer:</strong> room codes and status, participants, turns, game actions, invitations, and reconnection events.</li>
        <li><strong>Device and use:</strong> browser-stored preferences such as language, sound, and accessibility, plus basic technical information needed for security and operation.</li>
        <li><strong>Communications:</strong> an invitee's address when you choose to email an invitation and messages you send for support.</li>
      </ul></LegalSection>
      <LegalSection title="3. How we use information"><p>We use it to create and protect accounts; save profiles and progress; operate local and online games; synchronize rooms in real time; display scores and achievements; send confirmations, password recovery messages, and requested invitations; provide support; prevent abuse; fix errors; and improve accessibility, performance, and experience.</p></LegalSection>
      <LegalSection title="4. What other people can see"><p>In rooms, matches, and leaderboards, other people may see your display name, profile picture, ready status, score, pairs, results, and relevant progress. We do not publicly display your email address. Do not use a name or picture you do not want to share with other players.</p></LegalSection>
      <LegalSection title="5. Providers and disclosure"><p>We may share limited information with providers that help operate Boricuir, including <strong>Supabase</strong> for authentication, database, storage, and real-time features; <strong>Resend</strong> for transactional email and invitations; and our hosting provider. We may also disclose information when required by law, to protect rights or safety, or as part of a service reorganization with appropriate safeguards. We do not sell personal information.</p></LegalSection>
      <LegalSection title="6. Cookies and local storage"><p>Boricuir may use local storage and similar technologies to maintain your session, preferences, active room, and game state. You can clear this data through your browser, though some features may reset or stop working until you sign in again.</p></LegalSection>
      <LegalSection title="7. Retention"><p>We keep information while your account is active or as needed to provide the service, maintain legitimate records, resolve disputes, prevent fraud, and meet legal obligations. Expired-room data may be deleted or de-identified. If you request account deletion, we may retain limited information where required for legal or security reasons.</p></LegalSection>
      <LegalSection title="8. Your choices and rights"><p>You can update your name and picture from your profile, change preferences in Settings, and request access, correction, or deletion by emailing <a href="mailto:sexed.mitchell@gmail.com">sexed.mitchell@gmail.com</a>. We may verify your identity first. You may opt out of promotional messages if offered; essential account emails may still be necessary.</p></LegalSection>
      <LegalSection title="9. Security"><p>We use reasonable technical and organizational safeguards, including authentication and access controls. No system is completely secure. Use a unique password, protect your credentials, and tell us if you suspect unauthorized access.</p></LegalSection>
      <LegalSection title="10. Children"><p>Boricuir is not directed to children under 13, and we do not knowingly collect personal information from children under 13. If you believe we received such information, contact us so we can review and remove it. Minors should use the service with parent or guardian authorization where appropriate.</p></LegalSection>
      <LegalSection title="11. Processing outside Puerto Rico"><p>Our providers may process information in the United States or other places where they operate. By using Boricuir, you understand that information may be processed outside Puerto Rico, subject to applicable protections.</p></LegalSection>
      <LegalSection title="12. Changes and contact"><p>We may update this Policy to reflect changes to the game, providers, or legal requirements. We will post the revised version and effective date and, for material changes, aim to provide notice in the service. Questions or requests: <a href="mailto:sexed.mitchell@gmail.com">sexed.mitchell@gmail.com</a> or <a href="https://www.sexkul.com" target="_blank" rel="noreferrer">www.sexkul.com</a>.</p></LegalSection>
    </div>
  );
}

function TermsContent({ spanish: es }: { spanish: boolean }) {
  if (es) return (
    <div className="legal-content">
      <p className="legal-lead">Estos Términos forman un acuerdo entre tú y Sexkúl, creador de Boricuir Memory. Al crear una cuenta o utilizar Boricuir, aceptas estos Términos y nuestra Política de Privacidad.</p>
      <aside className="legal-summary"><strong>Juega con respeto</strong><span>Boricuir celebra la diversidad LGBTQIA+ y puertorriqueña. No toleramos acoso, odio, suplantación, fraude ni interferencia con otras personas.</span></aside>
      <LegalSection title="1. Elegibilidad y aceptación"><p>Debes tener al menos 13 años para usar Boricuir. Si eres menor de edad donde vives, necesitas autorización de tu madre, padre o persona tutora. Si no aceptas estos Términos, no utilices el servicio.</p></LegalSection>
      <LegalSection title="2. Tu cuenta"><p>Debes proporcionar información correcta, mantener tus credenciales seguras y responder por la actividad de tu cuenta. No compartas contraseñas ni accedas a cuentas ajenas. Podemos pedir confirmación de correo o tomar medidas para proteger una cuenta comprometida.</p></LegalSection>
      <LegalSection title="3. Licencia de uso"><p>Te concedemos una licencia personal, limitada, revocable, no exclusiva e intransferible para usar Boricuir con fines personales y no comerciales conforme a estos Términos. No puedes copiar, vender, sublicenciar, extraer, modificar, distribuir, realizar ingeniería inversa ni explotar el juego, las cartas, ilustraciones, textos, marcas o código salvo autorización escrita o lo permitido por ley.</p></LegalSection>
      <LegalSection title="4. Conducta"><p>No puedes acosar, amenazar, discriminar o publicar odio; usar nombres o imágenes engañosas u ofensivas; hacer trampa, automatizar jugadas o manipular puntuaciones; interferir con salas, servidores o seguridad; introducir malware; recopilar datos de otras personas; enviar invitaciones no deseadas; ni usar Boricuir para actividades ilegales.</p></LegalSection>
      <LegalSection title="5. Perfil y contenido que aportas"><p>Conservas los derechos que tengas sobre tu foto de perfil y demás contenido que aportes. Nos otorgas una licencia mundial, no exclusiva y libre de regalías para alojarlo, adaptarlo técnicamente y mostrarlo únicamente según sea necesario para operar Boricuir. Declaras que tienes derecho a usarlo y que no infringe derechos ni estos Términos. Podemos retirar contenido inadecuado.</p></LegalSection>
      <LegalSection title="6. Partidas, puntuaciones y juego limpio"><p>Los resultados dependen del funcionamiento del juego y pueden verse afectados por conexión, reconexión, expiración de sala o errores. Podemos corregir, anular o eliminar resultados, progreso o clasificaciones razonablemente asociados con abuso, manipulación o fallas técnicas. Los logros y puntos no tienen valor monetario y no pueden venderse ni transferirse.</p></LegalSection>
      <LegalSection title="7. Contenido educativo"><p>Boricuir presenta temas LGBTQIA+, puertorriqueños y de salud sexual con fines educativos y de entretenimiento. No sustituye asesoramiento médico, psicológico, legal ni profesional. Consulta a una persona profesional cualificada para decisiones sobre tu salud o situación particular.</p></LegalSection>
      <LegalSection title="8. Propiedad intelectual"><p>Boricuir Memory, su selección y diseño, cartas, personajes, ilustraciones, logotipos, textos, audio, software y demás materiales pertenecen a Sexkúl o a sus licenciantes y están protegidos por las leyes aplicables. “Boricuir Memory” y “Sexkúl” identifican sus respectivos productos y servicios. Estos Términos no transfieren propiedad.</p></LegalSection>
      <LegalSection title="9. Servicios externos"><p>Boricuir depende de proveedores externos, incluyendo Supabase, Resend y alojamiento web, y puede enlazar a otros sitios. Esos servicios tienen sus propios términos y políticas. No controlamos ni respondemos por contenido o prácticas externas.</p></LegalSection>
      <LegalSection title="10. Disponibilidad y cambios"><p>Podemos añadir, cambiar, suspender o retirar funciones, modos, contenido o acceso para mantener, proteger o mejorar el servicio. No garantizamos disponibilidad ininterrumpida ni que cada error sea corregido. Cuando sea razonable, intentaremos evitar pérdida innecesaria de progreso.</p></LegalSection>
      <LegalSection title="11. Suspensión y terminación"><p>Puedes dejar de usar Boricuir y solicitar la eliminación de tu cuenta. Podemos limitar, suspender o terminar acceso cuando razonablemente creamos que violaste estos Términos, creaste riesgo, actuaste ilegalmente o cuando sea necesario para proteger el servicio o a su comunidad. Las disposiciones que por naturaleza deban continuar permanecerán vigentes.</p></LegalSection>
      <LegalSection title="12. Descargos y límite de responsabilidad"><p>En la medida permitida por ley, Boricuir se ofrece “tal cual” y “según disponibilidad”, sin garantías implícitas de comerciabilidad, idoneidad o no infracción. Sexkúl no será responsable por daños indirectos, incidentales, especiales, consecuentes o pérdida de datos, progreso o ganancias derivados del uso o imposibilidad de uso. Nada aquí limita derechos que legalmente no puedan renunciarse.</p></LegalSection>
      <LegalSection title="13. Ley aplicable y disputas"><p>Estos Términos se rigen por las leyes aplicables del Estado Libre Asociado de Puerto Rico y las leyes federales de Estados Unidos, sin perjuicio de protecciones obligatorias del consumidor. Antes de presentar una reclamación, contáctanos para intentar resolverla informalmente. Cuando la ley lo permita, las disputas se atenderán en los tribunales competentes de Puerto Rico.</p></LegalSection>
      <LegalSection title="14. Cambios, separabilidad y contacto"><p>Podemos actualizar estos Términos. Publicaremos la versión revisada y su fecha de vigencia; seguir usando Boricuir después de que entren en vigor significa que aceptas los cambios. Si una disposición no puede aplicarse, las demás continuarán vigentes. Estos Términos y la Política de Privacidad constituyen el acuerdo sobre el servicio. Contacto: <a href="mailto:sexed.mitchell@gmail.com">sexed.mitchell@gmail.com</a> o <a href="https://www.sexkul.com" target="_blank" rel="noreferrer">www.sexkul.com</a>.</p></LegalSection>
    </div>
  );

  return (
    <div className="legal-content">
      <p className="legal-lead">These Terms form an agreement between you and Sexkúl, creator of Boricuir Memory. By creating an account or using Boricuir, you agree to these Terms and our Privacy Policy.</p>
      <aside className="legal-summary"><strong>Play with respect</strong><span>Boricuir celebrates LGBTQIA+ and Puerto Rican diversity. We do not tolerate harassment, hate, impersonation, fraud, or interference with others.</span></aside>
      <LegalSection title="1. Eligibility and acceptance"><p>You must be at least 13 to use Boricuir. If you are a minor where you live, you need permission from a parent or guardian. If you do not agree to these Terms, do not use the service.</p></LegalSection>
      <LegalSection title="2. Your account"><p>You must provide accurate information, keep your credentials secure, and are responsible for activity under your account. Do not share passwords or access another person's account. We may require email confirmation or take steps to protect a compromised account.</p></LegalSection>
      <LegalSection title="3. License to use Boricuir"><p>We grant you a personal, limited, revocable, non-exclusive, non-transferable license to use Boricuir for personal, noncommercial purposes under these Terms. You may not copy, sell, sublicense, scrape, modify, distribute, reverse engineer, or exploit the game, cards, artwork, text, marks, or code without written permission or as allowed by law.</p></LegalSection>
      <LegalSection title="4. Conduct"><p>You may not harass, threaten, discriminate, or post hateful content; use misleading or offensive names or images; cheat, automate play, or manipulate scores; interfere with rooms, servers, or security; introduce malware; collect others' data; send unwanted invitations; or use Boricuir for unlawful activity.</p></LegalSection>
      <LegalSection title="5. Profile and submitted content"><p>You keep any rights you hold in your profile picture and other content you submit. You grant us a worldwide, non-exclusive, royalty-free license to host, technically adapt, and display it only as needed to operate Boricuir. You represent that you have the right to use it and that it does not violate rights or these Terms. We may remove inappropriate content.</p></LegalSection>
      <LegalSection title="6. Games, scores, and fair play"><p>Results depend on game operation and may be affected by connectivity, reconnection, room expiration, or errors. We may correct, void, or remove results, progress, or leaderboard entries reasonably connected to abuse, manipulation, or technical failures. Achievements and points have no monetary value and cannot be sold or transferred.</p></LegalSection>
      <LegalSection title="7. Educational content"><p>Boricuir presents LGBTQIA+, Puerto Rican, and sexual-health topics for education and entertainment. It is not medical, mental-health, legal, or other professional advice. Consult a qualified professional for decisions about your health or circumstances.</p></LegalSection>
      <LegalSection title="8. Intellectual property"><p>Boricuir Memory, its selection and design, cards, characters, artwork, logos, text, audio, software, and other materials belong to Sexkúl or its licensors and are protected by applicable law. “Boricuir Memory” and “Sexkúl” identify their respective products and services. These Terms do not transfer ownership.</p></LegalSection>
      <LegalSection title="9. Third-party services"><p>Boricuir relies on third-party providers, including Supabase, Resend, and web hosting, and may link to other sites. Those services have their own terms and policies. We do not control or accept responsibility for external content or practices.</p></LegalSection>
      <LegalSection title="10. Availability and changes"><p>We may add, change, suspend, or remove features, modes, content, or access to maintain, protect, or improve the service. We do not guarantee uninterrupted availability or that every error will be corrected. Where reasonable, we will try to avoid unnecessary loss of progress.</p></LegalSection>
      <LegalSection title="11. Suspension and termination"><p>You may stop using Boricuir and request account deletion. We may limit, suspend, or terminate access when we reasonably believe you violated these Terms, created risk, acted unlawfully, or when necessary to protect the service or community. Provisions that should survive by their nature will remain effective.</p></LegalSection>
      <LegalSection title="12. Disclaimers and limitation of liability"><p>To the extent allowed by law, Boricuir is provided “as is” and “as available,” without implied warranties of merchantability, fitness, or non-infringement. Sexkúl will not be liable for indirect, incidental, special, consequential damages, or loss of data, progress, or profits arising from use or inability to use the service. Nothing here limits rights that legally cannot be waived.</p></LegalSection>
      <LegalSection title="13. Governing law and disputes"><p>These Terms are governed by applicable laws of the Commonwealth of Puerto Rico and federal laws of the United States, without limiting mandatory consumer protections. Before filing a claim, contact us so we can try to resolve it informally. Where permitted, disputes will be handled in courts of competent jurisdiction in Puerto Rico.</p></LegalSection>
      <LegalSection title="14. Changes, severability, and contact"><p>We may update these Terms. We will post the revised version and effective date; continued use after they take effect means you accept the changes. If one provision cannot be enforced, the others remain effective. These Terms and the Privacy Policy form the agreement about the service. Contact: <a href="mailto:sexed.mitchell@gmail.com">sexed.mitchell@gmail.com</a> or <a href="https://www.sexkul.com" target="_blank" rel="noreferrer">www.sexkul.com</a>.</p></LegalSection>
    </div>
  );
}

function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="legal-section"><h2>{title}</h2>{children}</section>;
}
