import Link from "next/link";
import { redirect } from "next/navigation";
import Brand from "@/components/brand";
import { createClient } from "@/lib/supabase/server";
import HostDashboard from "./host-dashboard";

export const metadata = { title: "Espace hébergeur | DOLOKALO" };
export const dynamic = "force-dynamic";
// The reservations route is deployed alongside the host dashboard.

export default async function HostPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion-hebergeur?next=/espace-hebergeur");

  const [{ data: destinations }, { data: organizations }] = await Promise.all([
    supabase.from("destinations").select("id,name,country_code").eq("kind", "city").eq("is_published", true).order("display_order"),
    supabase.from("organizations").select("id,name,status").eq("owner_id", user.id).order("created_at", { ascending: false }),
  ]);

  const orgs = organizations ?? [];
  const { data: properties } = orgs.length
    ? await supabase.from("accommodation_properties").select("id,title,status,destination_id,property_type,organization_id").in("organization_id", orgs.map((org) => org.id)).order("created_at", { ascending: false })
    : { data: [] };

  const prepared = orgs.map((org) => ({ ...org, properties: (properties ?? []).filter((property) => property.organization_id === org.id) }));

  return <main className="min-h-screen bg-[#f6f8fc] text-slate-900">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8"><Link href="/"><Brand /></Link><div className="flex items-center gap-3"><Link href="/espace-hebergeur/activites" className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100">Activités</Link><Link href="/espace-hebergeur/reservations" className="rounded-xl bg-[#174bdf] px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800">Réservations</Link><Link href="/hebergements" className="hidden text-sm font-semibold text-slate-500 hover:text-blue-700 sm:block">Voir les hébergements</Link><span className="hidden rounded-full border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 md:inline-flex">ESPACE HÉBERGEUR</span></div></div></header>
    <div className="mx-auto max-w-7xl px-5 py-9 sm:px-8 sm:py-12">
      <div className="mb-9"><p className="text-[10px] font-extrabold tracking-[.22em] text-blue-700">DOLOKALO / PARTENAIRES</p><h1 className="mt-3 text-3xl font-bold tracking-[-.04em] text-[#102044] sm:text-4xl">Gérez vos hébergements.</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">Préparez vos fiches, présentez vos établissements et rendez-les accessibles aux voyageurs.</p></div>
      <HostDashboard destinations={destinations ?? []} initialOrganizations={prepared} />
    </div>
  </main>;
}
