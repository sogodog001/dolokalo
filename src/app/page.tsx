import Link from "next/link";
import Brand from "@/components/brand";
import styles from "./experience.module.css";

const destinations = [
  { name: "Marrakech", country: "Maroc", note: "Culture, architecture et escapades", image: "https://images.unsplash.com/photo-1539020140153-e479b8c22e70?auto=format&fit=crop&w=1000&q=85" },
  { name: "Dakar", country: "Sénégal", note: "Océan, créativité et gastronomie", image: "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=1000&q=85" },
  { name: "Istanbul", country: "Turquie", note: "Entre deux continents", image: "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=1000&q=85" },
];

export default function Home() {
  return (
    <main className={styles.page}>
      <header className={`${styles.header} ${styles.motionNav}`}>
        <Link href="/" aria-label="DOLOKALO, accueil"><Brand /></Link>
        <nav className={styles.navigation} aria-label="Navigation principale">
          <Link href="/explorer">Explorer</Link>
          <Link href="/hebergements">Hébergements</Link>
          <Link href="/connexion">Connexion</Link>
          <Link className={styles.navCta} href="/inscription">Créer un compte</Link>
        </nav>
      </header>

      <section className={`${styles.hero} ${styles.motionHero}`}>
        <div className={styles.heroCopy}>
          <div className={styles.kicker}><span /> LE MONDE DE VOS EXPÉRIENCES</div>
          <h1>Le monde s’ouvre.<br /><em>À vous de vivre.</em></h1>
          <p className={styles.heroText}>Explorez de nouvelles destinations, trouvez votre prochain hébergement et préparez vos expériences depuis une seule plateforme.</p>
          <div className={styles.heroActions}>
            <Link className={styles.primaryButton} href="/explorer">Explorer le monde <span>↗</span></Link>
            <Link className={styles.secondaryButton} href="/hebergements">Trouver un hébergement</Link>
          </div>
          <div className={styles.heroMeta}><span>Une plateforme ouverte sur le monde</span><span>Des découvertes à votre rythme</span></div>
        </div>
        <div className={styles.heroVisual} role="img" aria-label="Paysage de voyage au bord de la mer">
          <div className={styles.visualOverlay}>
            <span className={styles.visualEyebrow}>VOTRE PROCHAINE HISTOIRE</span>
            <strong>Commence<br />quelque part.</strong>
            <span className={styles.visualBottom}>DÉCOUVRIR · SÉJOURNER · VIVRE</span>
          </div>
        </div>
      </section>

      <section className={`${styles.searchSection} ${styles.motionSection}`} aria-label="Rechercher un séjour">
        <div className={styles.searchIntro}><span>PLANIFIEZ VOTRE PROCHAIN DÉPART</span><h2>Où souhaitez-vous aller ?</h2></div>
        <form className={styles.searchBar} action="/hebergements" method="get">
          <label><span>DESTINATION</span><input name="destination" placeholder="Ville, pays ou région" /></label>
          <label><span>ARRIVÉE</span><input name="arrivee" type="date" /></label>
          <label><span>DÉPART</span><input name="depart" type="date" /></label>
          <label><span>VOYAGEURS</span><select name="voyageurs" defaultValue="2"><option value="1">1 voyageur</option><option value="2">2 voyageurs</option><option value="3">3 voyageurs</option><option value="4">4 voyageurs</option><option value="5">5 voyageurs ou plus</option></select></label>
          <button className={styles.searchButton} type="submit">Rechercher <span>↗</span></button>
        </form>
      </section>

      <section className={`${styles.destinations} ${styles.motionSection}`}>
        <div className={styles.sectionHeading}><div><span>PREMIÈRES INSPIRATIONS</span><h2>Le monde vous attend.</h2><p>Quelques destinations pour commencer à imaginer votre prochain voyage.</p></div><Link href="/explorer">Voir explorer <span>↗</span></Link></div>
        <div className={styles.destinationGrid}>
          {destinations.map((destination) => <article className={`${styles.destinationCard} ${styles.motionCard}`} style={{ animationDelay: `${0.08 * destinations.indexOf(destination)}s` }} key={destination.name}>
            <div className={styles.destinationImage} style={{ backgroundImage: `url("${destination.image}")` }} />
            <div className={styles.destinationInfo}><span>{destination.country}</span><h3>{destination.name}</h3><p>{destination.note}</p></div>
          </article>)}
        </div>
      </section>

      <section className={`${styles.dualSection} ${styles.motionSection}`}>
        <Link href="/explorer" className={styles.featurePanel}><span>01 / EXPLORER</span><h2>Des lieux à découvrir.<br />Des expériences à vivre.</h2><p>Parcourez les destinations et trouvez l’inspiration pour votre prochain départ.</p><b>Explorer les destinations ↗</b></Link>
        <Link href="/hebergements" className={styles.featurePanel + " " + styles.stayPanel}><span>02 / SÉJOURNER</span><h2>Le bon endroit<br />pour votre séjour.</h2><p>Préparez votre recherche d’hébergement et centralisez les informations de votre voyage.</p><b>Découvrir les hébergements ↗</b></Link>
      </section>

      <footer className={styles.footer}><Brand /><span>Le monde de vos expériences.</span><span>© {new Date().getFullYear()} DOLOKALO</span></footer>
    </main>
  );
}
