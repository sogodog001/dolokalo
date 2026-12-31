import Link from "next/link";
import Brand from "@/components/brand";
import styles from "../experience.module.css";
import { destinations } from "./destinations";
export const metadata = { title: "Explorer les destinations" };
type Props = { searchParams: Promise<{ destination?: string }> };
export default async function ExplorerPage({ searchParams }: Props) {
 const params=await searchParams; const query=params.destination?.trim().toLocaleLowerCase("fr")??"";
 const filtered=destinations.filter(item=>`${item.name} ${item.country} ${item.region}`.toLocaleLowerCase("fr").includes(query));
 return <main className={styles.page}><header className={styles.header}><Link href="/"><Brand/></Link><nav className={styles.navigation}><Link href="/">Accueil</Link><Link href="/hebergements">Hébergements</Link><Link href="/connexion">Connexion</Link><Link className={styles.navCta} href="/inscription">Créer un compte</Link></nav></header>
 <section className={styles.destinations} style={{paddingTop:58}}><div className={styles.sectionHeading}><div><span>DOLOKALO / EXPLORER</span><h2>Le monde à portée de découverte.</h2><p>Des idées de destinations pour préparer votre prochaine expérience.</p></div></div>
 <form className={styles.exploreSearch} action="/explorer" method="get"><label htmlFor="destination-search">DESTINATION, PAYS OU RÉGION</label><div><input id="destination-search" name="destination" defaultValue={params.destination??""} placeholder="Ex. : Marrakech, Maroc, Afrique…"/><button type="submit">Rechercher ↗</button></div></form>
 <div className={styles.catalogMeta}><strong>{filtered.length} destination{filtered.length>1?"s":""}</strong><span>Suggestions de découverte · Catalogue initial</span></div>
 {filtered.length?<div className={styles.destinationGrid}>{filtered.map(item=><Link href={`/explorer/${item.slug}`} className={styles.destinationCard} key={item.slug}><div className={styles.destinationImage} style={{backgroundImage:`url("${item.image}")`}}/><div className={styles.destinationInfo}><span>{item.country} · {item.region}</span><h3>{item.name}</h3><p>{item.summary}</p><b className={styles.cardLink}>Découvrir la destination ↗</b></div></Link>)}</div>:<div className={styles.emptyState}>Aucune destination ne correspond à cette recherche. Essayez un autre nom de ville ou de pays.</div>}
 <p className={styles.catalogNote}>Ces fiches sont des guides de découverte. Les informations pratiques, conditions d’entrée et disponibilités doivent être vérifiées avant tout départ.</p></section>
 <footer className={styles.footer}><Brand/><span>Le monde de vos expériences.</span><span>© {new Date().getFullYear()} DOLOKALO</span></footer></main>;
}