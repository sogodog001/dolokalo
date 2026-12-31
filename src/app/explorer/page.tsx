import Link from "next/link";
import Brand from "@/components/brand";
import styles from "../experience.module.css";

export const metadata = { title: "Explorer les destinations" };

export default function ExplorerPage() {
  return <main className={styles.page}>
    <header className={styles.header}><Link href="/"><Brand /></Link><nav className={styles.navigation}><Link href="/">Accueil</Link><Link href="/hebergements">Hébergements</Link><Link href="/connexion">Connexion</Link><Link className={styles.navCta} href="/inscription">Créer un compte</Link></nav></header>
    <section className={styles.destinations} style={{paddingTop:64}}>
      <div className={styles.sectionHeading}><div><span>DOLOKALO / EXPLORER</span><h2>Le monde à portée de découverte.</h2><p>Explorez les destinations et préparez les expériences qui vous ressemblent.</p></div></div>
      <div className={styles.searchSection}>
        <h2 className={styles.searchIntro}>Commencez par une destination</h2>
        <form className={styles.searchBar} action="/explorer" method="get">
          <label><span>VILLE, PAYS OU RÉGION</span><input name="destination" placeholder="Ex. : Marrakech, Maroc" /></label>
          <button className={styles.searchButton} type="submit">Explorer ↗</button>
        </form>
        <p style={{fontSize:12,color:"#667085",lineHeight:1.7,marginTop:18}}>Notre espace de découverte est en cours de construction. Les guides, activités et fiches destinations seront ajoutés progressivement, avec des informations vérifiées.</p>
      </div>
      <div style={{marginTop:35}}><Link href="/" style={{color:"#174bdf",fontSize:13,fontWeight:700}}>← Retour à l’accueil</Link></div>
    </section>
    <footer className={styles.footer}><Brand /><span>Le monde de vos expériences.</span><span>© {new Date().getFullYear()} DOLOKALO</span></footer>
  </main>;
}
