import Link from "next/link";
import Brand from "@/components/brand";
import styles from "../experience.module.css";

type Props = { searchParams: Promise<{ destination?: string; arrivee?: string; depart?: string; voyageurs?: string }> };
export const metadata = { title: "Rechercher un hébergement" };

export default async function HebergementsPage({ searchParams }: Props) {
  const params = await searchParams;
  const destination = params.destination?.trim();
  return <main className={styles.page}>
    <header className={styles.header}><Link href="/"><Brand /></Link><nav className={styles.navigation}><Link href="/">Accueil</Link><Link href="/explorer">Explorer</Link><Link href="/connexion">Connexion</Link><Link className={styles.navCta} href="/inscription">Créer un compte</Link></nav></header>
    <section className={styles.destinations} style={{paddingTop:64}}>
      <div className={styles.sectionHeading}><div><span>DOLOKALO / SÉJOURNER</span><h2>Trouvez votre prochain point de chute.</h2><p>Préparez votre séjour et centralisez les détails essentiels de votre recherche.</p></div></div>
      <div className={styles.searchSection}>
        <form className={styles.searchBar} action="/hebergements" method="get">
          <label><span>DESTINATION</span><input name="destination" defaultValue={destination ?? ""} placeholder="Ville ou pays" /></label>
          <label><span>ARRIVÉE</span><input name="arrivee" type="date" defaultValue={params.arrivee} /></label>
          <label><span>DÉPART</span><input name="depart" type="date" defaultValue={params.depart} /></label>
          <label><span>VOYAGEURS</span><select name="voyageurs" defaultValue={params.voyageurs ?? "2"}><option value="1">1 voyageur</option><option value="2">2 voyageurs</option><option value="3">3 voyageurs</option><option value="4">4 voyageurs</option><option value="5">5 voyageurs ou plus</option></select></label>
          <button className={styles.searchButton} type="submit">Rechercher ↗</button>
        </form>
        <div style={{marginTop:24,padding:"19px 20px",background:"#fff",border:"1px solid #e3e9f3",borderRadius:12}}>
          <span style={{fontSize:10,letterSpacing:1.2,fontWeight:800,color:"#174bdf"}}>ESPACE HÉBERGEMENTS</span>
          <h3 style={{fontSize:19,color:"#101d3b",margin:"8px 0"}}>{destination ? `Votre recherche : ${destination}` : "Le catalogue d’hébergements se prépare."}</h3>
          <p style={{fontSize:12,color:"#667085",lineHeight:1.7,margin:0}}>Le moteur de recherche et les fiches d’hébergements seront connectés à un catalogue réel dans une prochaine étape. Aucun établissement, tarif ou disponibilité fictif ne sera affiché.</p>
        </div>
      </div>
      <div style={{marginTop:35}}><Link href="/" style={{color:"#174bdf",fontSize:13,fontWeight:700}}>← Retour à l’accueil</Link></div>
    </section>
    <footer className={styles.footer}><Brand /><span>Le monde de vos expériences.</span><span>© {new Date().getFullYear()} DOLOKALO</span></footer>
  </main>;
}
