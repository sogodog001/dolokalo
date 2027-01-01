import Link from "next/link";
import { redirect } from "next/navigation";
import Brand from "@/components/brand";
import { createClient } from "@/lib/supabase/server";
import ActivitiesManager from "./activities-manager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Activités | Espace professionnel DOLOKALO" };

export default async function HostActivitiesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion-hebergeur?next=/espace-hebergeur/activites");
  const { data: organizations } = await supabase.from("organizations")
    .select("id,name,country_code").eq("owner_id", user.id).order("created_at", { ascending: false });
  const orgs = organizations ?? [];
  const { data: activities } = orgs.length
    ? await supabase.from("experience_activities")
      .select("id,organization_id,title,category,city,address_line,country_code,duration_minutes,capacity,price,currency,status,latitude,longitude")
      .in("organization_id", orgs.map((org) => org.id)).order("created_at", { ascending: false })
    : { data: [] };
  return <main className="min-h-screen bg-[#f6f8fc] text-slate-900">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8"><Link href="/"><Brand /></Link><nav className="flex items-center gap-3"><Link href="/espace-hebergeur" className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-blue-200 hover:text-blue-700">Tableau de bord</Link><Link href="/espace-hebergeur/reservations" className="rounded-xl bg-[#174bdf] px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800">Réservations</Link></nav></div></header>
    <div className="mx-auto max-w-7xl px-5 py-9 sm:px-8 sm:py-12">
      <div className="mb-8"><p className="text-[10px] font-extrabold tracking-[.22em] text-blue-700">DOLOKALO / ESPACE PROFESSIONNEL</p><h1 className="mt-3 text-3xl font-bold tracking-[-.04em] text-[#102044] sm:text-4xl">Gérez vos activités.</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">Publiez les expériences que vous proposez et indiquez précisément où elles se déroulent, même si le lieu est différent de votre établissement.</p></div>
      <ActivitiesManager organizations={orgs} initialActivities={(activities ?? []) as any} />
    </div>
  </main>;
}
