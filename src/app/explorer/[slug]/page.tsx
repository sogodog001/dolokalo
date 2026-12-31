import Link from "next/link";
import { notFound } from "next/navigation";
import Brand from "@/components/brand";
import styles from "../../experience.module.css";
import { destinations, getDestination } from "../destinations";
export function generateStaticParams(){return destinations.map(item=>({slug:item.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const item=getDestination(slug);return{title:item?item.name:"Destination"};}
export default async function DestinationPage({params}:{params:Promise<{slug:string}>}) {
 const {slug}=await params;const item=getDestination(slug);if(!item)notFound();
 return <main className={styles.page}><header className={styles.header}><Link href="/"><Brand/></Link><nav className={styles.navigation}><Link href="/explorer">Explorer</Link><Link href="/hebergements">Hébergements</Link><Link href="/connexion">Connexion</Link><Link className={styles.navCta} href="/inscription">Créer un compte</Link></nav></header>
 <section className={styles.destinationDetail}><Link href="/explorer" className={styles.backLink}>← Toutes les destinations</Link>
 <div className={styles.detailHero} style={{backgroundImage:`linear-gradient(90deg,rgba(5,17,42,.78),rgba(5,17,42,.12)),url("${item.image}")`}}><span>{item.country} · {item.region}</span><h1>{item.name}</h1><p>{item.summary}</p></div>
 <div className={styles.detailColumns}><article><span className={styles.detailEyebrow}>À PROPOS</span><h2>Découvrez {item.name}.</h2><p>{item.description}</p><h3>À explorer</h3><ul>{item.highlights.map(x=><li key={x}>{x}</li>)}</ul></article>
 <aside className={styles.detailAside}><span className={styles.detailEyebrow}>PRÉPAREZ VOTRE SÉJOUR</span><h3>Envie de découvrir {item.name} ?</h3><p>Commencez à rechercher un hébergement pour organiser votre séjour.</p><Link href={`/hebergements?destination=${encodeURIComponent(item.name)}`}>Rechercher un hébergement ↗</Link><small>Les hébergements et disponibilités seront ajoutés après connexion à un catalogue vérifié.</small></aside></div></section>
 <footer className={styles.footer}><Brand/><span>Le monde de vos expériences.</span><span>© {new Date().getFullYear()} DOLOKALO</span></footer></main>;
}