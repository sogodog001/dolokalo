import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Brand from "@/components/brand";
import { createClient } from "@/lib/supabase/server";
import PropertyEditor from "./property-editor";

export const dynamic = "force-dynamic";
export const metadata = { title: "Fiche établissement | DOLOKALO" };

export default async function PropertyPage({ params }: { params: Promise<{ propertyId: string }> }) {
  const { propertyId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/connexion-hebergeur?next=/espace-hebergeur/${propertyId}`);

  const { data: property } = await supabase.from("accommodation_properties")
    .select("id,organization_id,destination_id,title,property_type,description,address_line,postal_code,check_in_time,check_out_time,status")
    .eq("id", propertyId).maybeSingle();
  if (!property) notFound();

  const [{ data: destination }, { data: rooms }, { data: photos }] = await Promise.all([
    supabase.from("destinations").select("id,name,country_code").eq("id", property.destination_id).maybeSingle(),
    supabase.from("room_types").select("id,name,description,max_guests,bed_configuration,base_price,currency,total_units,is_active").eq("property_id", property.id).order("created_at"),
    supabase.from("property_photos").select("id,image_url,alt_text,display_order,is_cover").eq("property_id", property.id).order("display_order"),
  ]);

  return <main className="min-h-screen bg-[#f6f8fc] text-slate-900">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5 sm:px-8"><Link href="/"><Brand /></Link><Link href="/espace-hebergeur" className="text-sm font-semibold text-blue-700 hover:text-blue-900">← Tableau de bord</Link></div></header>
    <div className="mx-auto max-w-6xl px-5 py-9 sm:px-8 sm:py-12">
      <p className="text-[10px] font-extrabold tracking-[.2em] text-blue-700">ESPACE HÉBERGEUR / CONFIGURATION</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#102044] sm:text-4xl">{property.title}</h1>
      <p className="mt-2 text-sm text-slate-500">Complétez les informations qui permettront aux voyageurs de comprendre votre établissement.</p>
      <div className="mt-8"><PropertyEditor property={property} destination={destination} initialRooms={rooms ?? []} initialPhotos={photos ?? []} /></div>
    </div>
  </main>;
}
