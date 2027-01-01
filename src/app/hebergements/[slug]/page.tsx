import Link from "next/link";
import { notFound } from "next/navigation";
import Brand from "@/components/brand";
import { createClient } from "@/lib/supabase/server";
import BookingRequest from "./booking-request";

export const dynamic = "force-dynamic";

const propertyTypeLabels: Record<string, string> = {
  hotel: "Hôtel",
  apartment: "Appartement",
  villa: "Villa",
  house: "Maison",
  guesthouse: "Maison d’hôtes",
  hostel: "Auberge",
  resort: "Resort",
  other: "Hébergement",
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("accommodation_properties").select("title").eq("slug", slug).eq("status", "published").maybeSingle();
  return { title: data?.title ? data.title + " | DOLOKALO" : "Hébergement | DOLOKALO" };
}

export default async function AccommodationDetail({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ arrivee?: string; depart?: string; voyageurs?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const supabase = await createClient();

  const { data: property } = await supabase
    .from("accommodation_properties")
    .select("id,title,slug,property_type,description,address_line,destination_id,check_in_time,check_out_time")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!property) notFound();

  const [{ data: rooms }, { data: photos }, { data: destination }, { data: propertyAmenities }] = await Promise.all([
    supabase.from("room_types").select("id,name,description,max_guests,bed_configuration,base_price,currency,total_units").eq("property_id", property.id).eq("is_active", true).order("base_price"),
    supabase.from("property_photos").select("id,image_url,alt_text,is_cover,display_order").eq("property_id", property.id).order("is_cover", { ascending: false }).order("display_order"),
    supabase.from("destinations").select("name").eq("id", property.destination_id).maybeSingle(),
    supabase.from("property_amenities").select("amenity_id").eq("property_id", property.id),
  ]);

  const amenityIds = (propertyAmenities ?? []).map((item) => item.amenity_id);
  const { data: amenities } = amenityIds.length
    ? await supabase.from("amenities").select("id,name,category").in("id", amenityIds).order("category").order("name")
    : { data: [] };

  const signedPhotos = await Promise.all(
    (photos ?? []).map(async (photo) => {
      const { data } = await supabase.storage.from("property-photos").createSignedUrl(photo.image_url, 3600);
      return { ...photo, image_url: data?.signedUrl ?? "" };
    }),
  );
  const visiblePhotos = signedPhotos.filter((photo) => photo.image_url);
  const guestCount = Math.max(1, Math.min(30, Number(query.voyageurs) || 2));

  return (
    <main className="min-h-screen bg-[#f6f8fc] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-5">
          <Link href="/" aria-label="DOLOKALO, accueil"><Brand /></Link>
          <Link href="/hebergements" className="rounded-full border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700">← Explorer les hébergements</Link>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 pb-16 pt-7 sm:pt-10">
        <nav aria-label="Fil d’Ariane" className="text-xs font-medium text-slate-500">
          <Link href="/hebergements" className="transition hover:text-blue-700">Hébergements</Link>
          <span className="mx-2 text-slate-300">/</span>
          <span>{destination?.name ?? "Destination"}</span>
        </nav>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-3 inline-flex rounded-full bg-blue-50 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[.16em] text-blue-700">
              {propertyTypeLabels[property.property_type] ?? "Hébergement"} · DOLOKALO
            </div>
            <h1 className="max-w-3xl text-3xl font-bold tracking-[-.045em] text-[#102044] sm:text-5xl">{property.title}</h1>
            {property.address_line && <p className="mt-3 flex items-center gap-2 text-sm text-slate-500"><span aria-hidden="true">⌖</span>{property.address_line}{destination?.name ? ` · ${destination.name}` : ""}</p>}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Votre destination</p>
            <p className="mt-1 text-sm font-bold text-[#102044]">{destination?.name ?? "À découvrir"}</p>
          </div>
        </div>

        {visiblePhotos.length ? (
          <section aria-label="Galerie photos de l’hébergement" className="mt-7 grid gap-2.5 sm:grid-cols-4 sm:grid-rows-2">
            {visiblePhotos.slice(0, 5).map((photo, index) => (
              <div key={photo.id} className={index === 0 ? "relative min-h-64 overflow-hidden rounded-2xl bg-slate-200 sm:col-span-2 sm:row-span-2 sm:min-h-[430px]" : "relative min-h-40 overflow-hidden rounded-2xl bg-slate-200 sm:min-h-0"}>
                <img src={photo.image_url} alt={photo.alt_text || `Photo ${index + 1} — ${property.title}`} className="absolute inset-0 h-full w-full object-cover transition duration-500 hover:scale-[1.025]" />
                {index === 0 && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/30 to-transparent" />}
              </div>
            ))}
          </section>
        ) : (
          <div className="mt-7 grid min-h-64 place-items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 text-center">
            <div><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-xl text-blue-700">⌂</div><p className="mt-3 text-sm font-semibold text-slate-700">La galerie de cet établissement sera bientôt disponible</p><p className="mt-1 text-xs text-slate-400">Les photos seront affichées ici dès leur publication.</p></div>
          </div>
        )}

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_370px]">
          <section className="min-w-0 space-y-6">
            <article className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_rgba(16,32,68,.035)] sm:p-7">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-lg text-blue-700">✦</div>
                <div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-blue-700">Présentation</p><h2 className="mt-0.5 text-xl font-bold tracking-tight text-[#102044]">À propos de cet hébergement</h2></div>
              </div>
              <p className="mt-5 whitespace-pre-line text-sm leading-7 text-slate-600">{property.description || "La description de cet établissement sera bientôt disponible."}</p>
              <div className="mt-6 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Heure d’arrivée</p><p className="mt-1.5 text-sm font-bold text-[#102044]">{property.check_in_time?.slice(0, 5) || "À confirmer"}</p></div>
                <div className="rounded-xl bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Heure de départ</p><p className="mt-1.5 text-sm font-bold text-[#102044]">{property.check_out_time?.slice(0, 5) || "À confirmer"}</p></div>
              </div>
            </article>

            <article className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_rgba(16,32,68,.035)] sm:p-7">
              <p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-blue-700">Confort & services</p>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-[#102044]">Équipements et services</h2>
              {amenities?.length ? (
                <div className="mt-5 flex flex-wrap gap-2">
                  {amenities.map((amenity) => <span key={amenity.id} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700"><span className="h-1.5 w-1.5 rounded-full bg-blue-600" />{amenity.name}</span>)}
                </div>
              ) : <p className="mt-3 text-sm leading-6 text-slate-500">Les équipements et services seront affichés ici dès qu’ils auront été renseignés par l’établissement.</p>}
            </article>

            <article>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-blue-700">Choisissez votre espace</p><h2 className="mt-1 text-xl font-bold tracking-tight text-[#102044]">Types de chambres</h2></div>
                <span className="text-xs text-slate-400">{rooms?.length ?? 0} option(s)</span>
              </div>
              {rooms?.length ? <div className="mt-4 space-y-3">{rooms.map((room) => (
                <div key={room.id} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(16,32,68,.035)] transition hover:border-blue-200">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0"><h3 className="text-base font-bold text-[#102044]">{room.name}</h3>{room.description && <p className="mt-1.5 max-w-xl text-sm leading-6 text-slate-500">{room.description}</p>}
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500"><span>♙ Jusqu’à {room.max_guests} voyageur(s)</span>{room.bed_configuration && <span>▱ {room.bed_configuration}</span>}</div>
                    </div>
                    <div className="shrink-0 rounded-xl bg-blue-50 px-4 py-3"><p className="text-[10px] font-bold uppercase tracking-wider text-blue-500">À partir de</p><p className="mt-1 text-lg font-extrabold tracking-tight text-blue-800">{Number(room.base_price).toLocaleString("fr-FR")} <span className="text-xs">{room.currency}</span></p><p className="text-[10px] text-blue-600">par nuit</p></div>
                  </div>
                </div>
              ))}</div> : <p className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">Les types de chambres seront présentés ici dès leur configuration par l’établissement.</p>}
            </article>
          </section>

          <aside className="lg:sticky lg:top-24">
            <BookingRequest propertyId={property.id} rooms={(rooms ?? []).map((room) => ({ id: room.id, name: room.name, max_guests: room.max_guests, base_price: Number(room.base_price), currency: room.currency }))} initialArrival={query.arrivee ?? ""} initialDeparture={query.depart ?? ""} initialGuests={guestCount} />
          </aside>
        </div>
      </div>
    </main>
  );
}
