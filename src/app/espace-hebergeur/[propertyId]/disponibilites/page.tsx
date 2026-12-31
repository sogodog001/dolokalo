import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Brand from "@/components/brand";
import { createClient } from "@/lib/supabase/server";
import AvailabilityCalendar from "./availability-calendar";

export const dynamic = "force-dynamic";
export const metadata = { title: "Disponibilités | DOLOKALO" };

export default async function AvailabilityPage({ params }: { params: Promise<{ propertyId: string }> }) {
  const { propertyId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/connexion?next=/espace-hebergeur/${propertyId}/disponibilites`);
  const { data: property } = await supabase.from("accommodation_properties").select("id,title").eq("id", propertyId).maybeSingle();
  if (!property) notFound();
  const { data: rooms } = await supabase.from("room_types").select("id,name,total_units,base_price,currency").eq("property_id", propertyId).eq("is_active", true).order("created_at");
  return <main className="min-h-screen bg-[#f6f8fc] text-slate-900">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5 sm:px-8"><Link href="/"><Brand /></Link><Link href={`/espace-hebergeur/${propertyId}`} className="text-sm font-semibold text-blue-700">← Retour à la fiche</Link></div></header>
    <div className="mx-auto max-w-6xl px-5 py-9 sm:px-8 sm:py-12">
      <p className="text-[10px] font-extrabold tracking-[.2em] text-blue-700">ESPACE HÉBERGEUR / DISPONIBILITÉS</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#102044] sm:text-4xl">Calendrier de disponibilité</h1>
      <p className="mt-2 text-sm text-slate-500">{property.title} · Gérez les dates et les tarifs de vos chambres.</p>
      <div className="mt-8"><AvailabilityCalendar propertyId={property.id} rooms={rooms ?? []} /></div>
    </div>
  </main>;
}
