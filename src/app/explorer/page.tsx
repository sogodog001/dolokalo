import Link from "next/link";
import Brand from "@/components/brand";
import styles from "../experience.module.css";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Explorer les destinations" };
export const revalidate = 300;

type Props = { searchParams: Promise<{ destination?: string }> };

export default async function ExplorerPage({ searchParams }: Props) {
  const params = await searchParams;
  const query = params.destination?.trim().toLocaleLowerCase("fr") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("destinations")
    .select("id,name,slug,country_code,region,summary,cover_image_url,parent_id")
    .eq("kind", "city")
    .eq("is_published", true)
    .order("display_order");

  const parentIds = [...new Set((data ?? []).map((item: any) => item.parent_id).filter(Boolean))];
  const { data: parents } = parentIds.length
    ? await supabase.from("destinations").select("id,name").in("id", parentIds)
    : { data: [] as Array<{id:string;name:string}> };
  const parentNames = new Map((parents ?? []).map((item) => [item.id, item.name]));
  const destinations = (data ?? []).map((item: any) => ({
    ...item,
    country: parentNames.get(item.parent_id) ?? item.country_code ?? "",
    image: item.cover_image_url ?? "",
  }));
  const filtered = destinations.filter((item: any) =>
    `${item.name} ${item.country} ${item.region ?? ""}`.toLocaleLowerCase("fr").includes(query)
  );

  return <main className={styles.page}>
    <header className={`${styles.header} ${styles.motionNav}`}><Link href="/"><Brand/></Link><nav className={styles.navigation}><Link href="/">Accueil</Link><Link href="/hebergements">Hébergements</Link><Link href="/connexion">Connexion</Link><Link className={styles.navCta} href="/inscription">Créer un compte</Link></nav></header>
    <section className={`${styles.destinations} ${styles.motionSection}`} style={{paddingTop:58}}>
      <div className={styles.sectionHeading}><div><span>DOLOKALO / EXPLORER</span><h2>Le monde à portée de découverte.</h2><p>Des idées de destinations pour préparer votre prochaine expérience.</p></div></div>
      <form className={styles.exploreSearch} action="/explorer" method="get"><label htmlFor="destination-search">DESTINATION, PAYS OU RÉGION</label><div><input id="destination-search" name="destination" defaultValue={params.destination??""} placeholder="Ex. : Marrakech, Maroc, Afrique…"/><button type="submit">Rechercher ↗</button></div></form>
      <div className={styles.catalogMeta}><strong>{filtered.length} destination{filtered.length>1?"s":""}</strong><span>Catalogue DOLOKALO · Données Supabase</span></div>
      {error ? <div className={styles.emptyState}>Le catalogue des destinations est momentanément indisponible. Réessayez dans quelques instants.</div> : filtered.length ? <div className={styles.destinationGrid}>{filtered.map((item: any)=><Link href={`/explorer/${item.slug}`} className={`${styles.destinationCard} ${styles.motionCard}`} style={{animationDelay: `${Math.min(filtered.indexOf(item), 7) * 65}ms`}} key={item.id}><div className={styles.destinationImage} style={{backgroundImage:item.image ? `url("${item.image}")` : undefined}}/><div className={styles.destinationInfo}><span>{item.country} · {item.region ?? "Destination"}</span><h3>{item.name}</h3><p>{item.summary}</p><b className={styles.cardLink}>Découvrir la destination ↗</b></div></Link>)}</div> : <div className={styles.emptyState}>Aucune destination ne correspond à cette recherche. Essayez un autre nom de ville ou de pays.</div>}
      <p className={styles.catalogNote}>Ces fiches sont des guides de découverte. Les informations pratiques, conditions d’entrée et disponibilités doivent être vérifiées avant tout départ.</p>
    </section>
    <footer className={styles.footer}><Brand/><span>Le monde de vos expériences.</span><span>© {new Date().getFullYear()} DOLOKALO</span></footer>
  </main>;
}
