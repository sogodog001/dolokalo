import Link from "next/link";
import Brand from "@/components/brand";
import { createClient } from "@/lib/supabase/server";
import styles from "../experience.module.css";

type Props = {
  searchParams: Promise<{
    destination?: string;
    arrivee?: string;
    depart?: string;
    voyageurs?: string;
    type?: string;
    budget?: string;
  }>;
};

type Property = {
  id: string;
  title: string;
  slug: string;
  property_type: string;
  description: string | null;
  address_line: string | null;
  destination_id: string;
  photos?: { image_url: string; alt_text: string | null; is_cover: boolean; display_order: number }[];
  rooms?: { id: string; name: string; base_price: number; currency: string; max_guests: number; is_active: boolean }[];
};

export const metadata = { title: "Hébergements | DOLOKALO" };
export const revalidate = 120;

const propertyLabels: Record<string, string> = {
  hotel: "Hôtel",
  apartment: "Appartement",
  villa: "Villa",
  guesthouse: "Maison d’hôtes",
  lodge: "Lodge",
  house: "Maison",
  hostel: "Auberge de jeunesse",
  resort: "Resort",
  other: "Autre hébergement",
};

export default async function HebergementsPage({ searchParams }: Props) {
  const params = await searchParams;
  const destination = params.destination?.trim() ?? "";
  const propertyType = params.type?.trim() ?? "";
  const guests = Math.max(1, Math.min(30, Number(params.voyageurs) || 2));
  const budget = Math.max(0, Number(params.budget) || 0);
  const arrival = params.arrivee ?? "";
  const departure = params.depart ?? "";
  const validDateRange = /^\\d{4}-\\d{2}-\\d{2}$/.test(arrival)
    && /^\\d{4}-\\d{2}-\\d{2}$/.test(departure)
    && departure > arrival
    && arrival >= new Date().toISOString().slice(0, 10);
  const supabase = await createClient();

  let destinationIds: string[] | null = null;
  let destinationNotFound = false;

  if (destination) {
    const { data: matches, error: destinationError } = await supabase
      .from("destinations")
      .select("id")
      .eq("is_published", true)
      .ilike("name", `%${destination}%`);

    if (!destinationError) {
      destinationIds = (matches ?? []).map((item: { id: string }) => item.id);
      destinationNotFound = destinationIds.length === 0;
    }
  }

  let properties: Property[] = [];
  let catalogueError = false;

  if (!destinationNotFound) {
    let query = supabase
      .from("accommodation_properties")
      .select("id,title,slug,property_type,description,address_line,destination_id")
      .eq("status", "published")
      .order("created_at", { ascending: false });

    if (destinationIds) query = query.in("destination_id", destinationIds);
    if (propertyType) query = query.eq("property_type", propertyType);

    const { data, error } = await query;
    catalogueError = Boolean(error);
    properties = (data ?? []) as Property[];

    if (properties.length > 0) {
      const ids = properties.map((property) => property.id);
      const [{ data: photos }, { data: rooms }] = await Promise.all([
        supabase
          .from("property_photos")
          .select("property_id,image_url,alt_text,is_cover,display_order")
          .in("property_id", ids)
          .order("display_order"),
        supabase
          .from("room_types")
          .select("id,property_id,name,base_price,currency,max_guests,is_active")
          .in("property_id", ids)
          .eq("is_active", true),
      ]);

      properties = properties.map((property) => ({
        ...property,
        photos: (photos ?? [])
          .filter((photo: { property_id: string }) => photo.property_id === property.id)
          .sort((a: { is_cover: boolean }, b: { is_cover: boolean }) => Number(b.is_cover) - Number(a.is_cover)),
        rooms: (rooms ?? []).filter((room: { property_id: string }) => room.property_id === property.id),
      }));

      properties = properties.map((property) => ({
        ...property,
        rooms: (property.rooms ?? []).filter((room) =>
          Number(room.max_guests) >= guests && (!budget || Number(room.base_price) <= budget)
        ),
      })).filter((property) => (property.rooms ?? []).length > 0);

      if (validDateRange && properties.length > 0) {
        const roomIds = properties.flatMap((property) => (property.rooms ?? []).map((room: any) => room.id).filter(Boolean));
        const { data: availability } = await supabase
          .from("room_availability")
          .select("room_type_id,stay_date,available_units,is_closed")
          .in("room_type_id", roomIds)
          .gte("stay_date", arrival)
          .lt("stay_date", departure);

        const requiredDays = Math.round((Date.parse(departure + "T00:00:00Z") - Date.parse(arrival + "T00:00:00Z")) / 86400000);
        const byRoom = new Map<string, Map<string, { available_units: number; is_closed: boolean }>>();
        for (const day of availability ?? []) {
          if (!byRoom.has(day.room_type_id)) byRoom.set(day.room_type_id, new Map());
          byRoom.get(day.room_type_id)!.set(day.stay_date, { available_units: Number(day.available_units), is_closed: Boolean(day.is_closed) });
        }
        properties = properties.map((property) => ({
          ...property,
          rooms: (property.rooms ?? []).filter((room: any) => {
            const roomDays = byRoom.get(room.id);
            if (!roomDays) return false;
            for (let offset = 0; offset < requiredDays; offset++) {
              const date = new Date(Date.parse(arrival + "T00:00:00Z") + offset * 86400000).toISOString().slice(0, 10);
              const day = roomDays.get(date);
              if (!day || day.is_closed || day.available_units < 1) return false;
            }
            return true;
          }),
        })).filter((property) => (property.rooms ?? []).length > 0);
      }

      properties = await Promise.all(properties.map(async (property) => ({
        ...property,
        photos: await Promise.all((property.photos ?? []).map(async (photo) => {
          const { data } = await supabase.storage.from("property-photos").createSignedUrl(photo.image_url, 3600);
          return { ...photo, image_url: data?.signedUrl ?? "" };
        })),
      })));
    }
  }

  const hasSearchDates = Boolean(params.arrivee || params.depart);

  return (
    <main className={styles.page}>
      <header className={`${styles.header} ${styles.motionNav}`}>
        <Brand />
        <nav className={styles.navigation}>
          <Link href="/">Accueil</Link>
          <Link href="/explorer">Explorer</Link>
          <Link href="/connexion">Connexion</Link>
          <Link className={styles.navCta} href="/inscription">Créer un compte</Link>
        </nav>
      </header>

      <section className={`${styles.destinations} ${styles.motionSection}`} style={{ paddingTop: 64 }}>
        <div className={styles.sectionHeading}>
          <div>
            <span>DOLOKALO / SÉJOURNER</span>
            <h2>Trouvez votre prochain point de chute.</h2>
            <p>Explorez des hébergements et préparez votre prochain séjour.</p>
          </div>
        </div>

        <div className={styles.searchSection}>
          <form className={styles.searchBar} action="/hebergements" method="get">
            <label>
              <span>DESTINATION</span>
              <input name="destination" defaultValue={destination} placeholder="Ville ou pays" />
            </label>
            <label>
              <span>ARRIVÉE</span>
              <input name="arrivee" type="date" defaultValue={params.arrivee} />
            </label>
            <label>
              <span>DÉPART</span>
              <input name="depart" type="date" defaultValue={params.depart} />
            </label>
            <label>
              <span>VOYAGEURS</span>
              <select name="voyageurs" defaultValue={String(guests)}>
                <option value="1">1 voyageur</option>
                <option value="2">2 voyageurs</option>
                <option value="3">3 voyageurs</option>
                <option value="4">4 voyageurs</option>
                <option value="5">5 voyageurs ou plus</option>
              </select>
            </label>
            <label>
              <span>TYPE D’HÉBERGEMENT</span>
              <select name="type" defaultValue={propertyType}>
                <option value="">Tous les types</option>
                <option value="hotel">Hôtel</option>
                <option value="apartment">Appartement</option>
                <option value="villa">Villa</option>
                <option value="house">Maison</option>
                <option value="guesthouse">Maison d’hôtes</option>
                <option value="hostel">Auberge de jeunesse</option>
                <option value="resort">Resort</option>
                <option value="other">Autre hébergement</option>
              </select>
            </label>
            <label>
              <span>BUDGET MAX. / NUIT</span>
              <input name="budget" type="number" min="0" step="1" inputMode="numeric" defaultValue={params.budget ?? ""} placeholder="Sans limite" />
            </label>
            <button className={styles.searchButton} type="submit">Rechercher ↗</button>
          </form>

          {hasSearchDates && (
            <p style={{ color: "#667085", fontSize: 12, margin: "14px 2px 0" }}>
              {validDateRange
                ? "Les résultats tiennent compte des jours ouverts et des unités disponibles dans le calendrier des hébergements. La disponibilité finale est revérifiée au moment de la demande."
                : "Veuillez choisir une arrivée à partir d’aujourd’hui et un départ postérieur à la date d’arrivée pour vérifier les disponibilités."}
            </p>
          )}
        </div>

        <div style={{ marginTop: 38 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 16, flexWrap: "wrap", marginBottom: 18 }}>
            <div>
              <span style={{ fontSize: 10, letterSpacing: 1.4, fontWeight: 800, color: "#174bdf" }}>SÉLECTION DOLOKALO</span>
              <h3 style={{ color: "#101d3b", fontSize: 22, margin: "7px 0 0" }}>
                {destination ? `Hébergements à ${destination}` : "Hébergements à découvrir"}
              </h3>
            </div>
            <span style={{ color: "#667085", fontSize: 12 }}>{properties.length} établissement{properties.length > 1 ? "s" : ""}</span>
          </div>

          {catalogueError ? (
            <div style={{ padding: 24, border: "1px solid #f0d4d4", borderRadius: 14, background: "#fffafa" }}>
              <h3 style={{ margin: "0 0 8px", color: "#8f3030", fontSize: 16 }}>Le catalogue est momentanément indisponible.</h3>
              <p style={{ margin: 0, color: "#667085", fontSize: 13 }}>Veuillez réessayer dans quelques instants.</p>
            </div>
          ) : properties.length === 0 ? (
            <div style={{ padding: "34px 26px", border: "1px solid #e3e9f3", borderRadius: 16, background: "#fff", textAlign: "center" }}>
              <div style={{ width: 48, height: 48, borderRadius: 14, background: "#eef3ff", color: "#174bdf", display: "grid", placeItems: "center", margin: "0 auto 16px", fontSize: 22 }}>⌂</div>
              <h3 style={{ fontSize: 19, color: "#101d3b", margin: "0 0 9px" }}>
                {destinationNotFound ? "Cette destination n’est pas encore référencée." : "Les premières adresses arrivent bientôt."}
              </h3>
              <p style={{ maxWidth: 520, margin: "0 auto", color: "#667085", fontSize: 13, lineHeight: 1.8 }}>
                {destinationNotFound
                  ? "Essayez le nom d’une autre ville ou explorez nos destinations pour trouver votre prochaine escapade."
                  : validDateRange
                    ? "Aucun hébergement publié ne dispose d’une disponibilité configurée pour toute cette période, avec les critères sélectionnés."
                    : "Aucun hébergement publié ne correspond à ces critères pour le moment. Modifiez votre recherche ou explorez une autre destination."}
              </p>
              <Link href="/explorer" style={{ display: "inline-block", marginTop: 19, color: "#174bdf", fontSize: 13, fontWeight: 750 }}>Explorer les destinations ↗</Link>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(250px,1fr))", gap: 18 }}>
              {properties.map((property) => {
                const cover = property.photos?.[0];
                const lowestRoom = property.rooms?.length
                  ? [...property.rooms].sort((a, b) => Number(a.base_price) - Number(b.base_price))[0]
                  : null;
                return (
                  <Link href={`/hebergements/${property.slug}?arrivee=${params.arrivee ?? ""}&depart=${params.depart ?? ""}&voyageurs=${params.voyageurs ?? "2"}`} key={property.id} className={styles.motionCard} style={{ display: "block", overflow: "hidden", border: "1px solid #e3e9f3", borderRadius: 15, background: "#fff", color: "inherit", textDecoration: "none", animationDelay: `${Math.min(properties.indexOf(property), 7) * 65}ms` }}>
                  <article>
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cover.image_url} alt={cover.alt_text || property.title} style={{ width: "100%", height: 190, objectFit: "cover" }} />
                    ) : (
                      <div style={{ height: 190, background: "linear-gradient(135deg,#edf2ff,#f7f8fc)", display: "grid", placeItems: "center", color: "#64748b", fontSize: 12 }}>Photos à venir</div>
                    )}
                    <div style={{ padding: 17 }}>
                      <span style={{ color: "#174bdf", fontSize: 10, fontWeight: 800, letterSpacing: 1 }}>{propertyLabels[property.property_type] || "Hébergement"}</span>
                      <h3 style={{ color: "#101d3b", fontSize: 17, margin: "7px 0" }}>{property.title}</h3>
                      {property.address_line && <p style={{ color: "#667085", fontSize: 12, margin: "0 0 8px" }}>{property.address_line}</p>}
                      {property.description && <p style={{ color: "#667085", fontSize: 12, lineHeight: 1.65 }}>{property.description.slice(0, 130)}{property.description.length > 130 ? "…" : ""}</p>}
                      {lowestRoom && <p style={{ color: "#101d3b", fontSize: 13, fontWeight: 700 }}>À partir de {Number(lowestRoom.base_price).toLocaleString("fr-FR")} {lowestRoom.currency} / nuit</p>}
                      <span style={{ display: "inline-block", marginTop: 14, color: "#174bdf", fontSize: 12, fontWeight: 800 }}>Voir les détails et réserver ↗</span>
                    </div>
                  </article>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ marginTop: 35 }}><Link href="/" style={{ color: "#174bdf", fontSize: 13, fontWeight: 700 }}>← Retour à l’accueil</Link></div>
      </section>

      <footer className={styles.footer}><Brand /><span>Le monde de vos expériences.</span><span>© {new Date().getFullYear()} DOLOKALO</span></footer>
    </main>
  );
}
