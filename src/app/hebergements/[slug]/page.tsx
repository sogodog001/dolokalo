import Link from "next/link";
import { notFound } from "next/navigation";
import Brand from "@/components/brand";
import { createClient } from "@/lib/supabase/server";
import BookingRequest from "./booking-request";

export const dynamic = "force-dynamic";
export async function generateMetadata({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  const supabase=await createClient();
  const {data}=await supabase.from("accommodation_properties").select("title").eq("slug",slug).eq("status","published").maybeSingle();
  return {title:data?.title ? data.title+" | DOLOKALO" : "Hébergement | DOLOKALO"};
}

export default async function AccommodationDetail({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{arrivee?:string;depart?:string;voyageurs?:string}>}) {
  const {slug}=await params;
  const query=await searchParams;
  const supabase=await createClient();
  const {data:property}=await supabase.from("accommodation_properties").select("id,title,slug,property_type,description,address_line,destination_id,check_in_time,check_out_time").eq("slug",slug).eq("status","published").maybeSingle();
  if(!property) notFound();
  const [{data:rooms},{data:photos},{data:destination}]=await Promise.all([
    supabase.from("room_types").select("id,name,description,max_guests,bed_configuration,base_price,currency,total_units").eq("property_id",property.id).eq("is_active",true).order("base_price"),
    supabase.from("property_photos").select("image_url,alt_text,is_cover,display_order").eq("property_id",property.id).order("display_order"),
    supabase.from("destinations").select("name").eq("id",property.destination_id).maybeSingle()
  ]);
  const signedPhotos=await Promise.all((photos??[]).map(async photo=>{const {data}=await supabase.storage.from("property-photos").createSignedUrl(photo.image_url,3600);return {...photo,image_url:data?.signedUrl??""};}));
  return <main className="min-h-screen bg-[#f7f9fd] text-slate-900">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5"><Link href="/"><Brand/></Link><Link href="/hebergements" className="text-sm font-semibold text-blue-700">← Tous les hébergements</Link></div></header>
    <div className="mx-auto max-w-6xl px-5 py-8 sm:py-12">
      <p className="text-[10px] font-extrabold tracking-[.2em] text-blue-700">DOLOKALO / SÉJOURNER / {destination?.name??"DESTINATION"}</p>
      <h1 className="mt-3 text-3xl font-bold tracking-[-.04em] text-[#102044] sm:text-5xl">{property.title}</h1>
      {property.address_line&&<p className="mt-3 text-sm text-slate-500">{property.address_line}</p>}
      {signedPhotos.length>0?<div className="mt-7 grid gap-3 sm:grid-cols-2">{signedPhotos.slice(0,5).map((photo,i)=><div key={photo.image_url} className={i===0?"overflow-hidden rounded-2xl sm:row-span-2":"overflow-hidden rounded-2xl"}><img src={photo.image_url} alt={photo.alt_text||property.title} className={"h-full min-h-44 w-full object-cover "+(i===0?"max-h-[440px]":"max-h-[214px]")}/></div>)}</div>:<div className="mt-7 grid min-h-56 place-items-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">Photos de l’établissement à venir</div>}
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_390px]">
        <section className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-bold text-[#102044]">À propos de cet hébergement</h2><p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">{property.description||"La description de cet établissement sera bientôt disponible."}</p><div className="mt-5 flex flex-wrap gap-5 text-xs text-slate-500"><span>Arrivée : {property.check_in_time?.slice(0,5)||"À confirmer"}</span><span>Départ : {property.check_out_time?.slice(0,5)||"À confirmer"}</span></div></div>
          <div><h2 className="text-xl font-bold text-[#102044]">Types de chambres</h2>{rooms?.length?<div className="mt-4 space-y-3">{rooms.map(room=><div key={room.id} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap justify-between gap-3"><div><h3 className="font-bold text-slate-900">{room.name}</h3>{room.description&&<p className="mt-1 text-sm text-slate-500">{room.description}</p>}<p className="mt-2 text-xs text-slate-500">Jusqu’à {room.max_guests} voyageur(s){room.bed_configuration?" · "+room.bed_configuration:""}</p></div><p className="text-sm font-bold text-blue-700">{Number(room.base_price).toLocaleString("fr-FR")} {room.currency} / nuit</p></div></div>)}</div>:<p className="mt-3 rounded-xl bg-white p-5 text-sm text-slate-500">Les types de chambres ne sont pas encore renseignés.</p>}</div>
        </section>
        <aside><BookingRequest propertyId={property.id} rooms={(rooms??[]).map(room=>({id:room.id,name:room.name,max_guests:room.max_guests,base_price:Number(room.base_price),currency:room.currency}))} initialArrival={query.arrivee??""} initialDeparture={query.depart??""} initialGuests={Math.max(1,Math.min(30,Number(query.voyageurs)||2))}/></aside>
      </div>
    </div>
  </main>;
}
