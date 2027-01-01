"use client";

import Link from "next/link";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Destination = { id: string; name: string; country_code: string | null };
type Property = { id: string; title: string; status: string; destination_id: string; property_type: string };
type Organization = { id: string; name: string; status: string; properties: Property[] };

const types = [
  ["hotel", "Hôtel"], ["apartment", "Appartement"], ["villa", "Villa"],
  ["guesthouse", "Maison d’hôtes"], ["resort", "Resort"],
];

function slugify(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export default function HostDashboard({ destinations, initialOrganizations }: { destinations: Destination[]; initialOrganizations: Organization[] }) {
  const router = useRouter();
  const supabase = createClient();
  const [organizations, setOrganizations] = useState(initialOrganizations);
  const [open, setOpen] = useState(initialOrganizations.length === 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [propertyTitle, setPropertyTitle] = useState("");
  const [propertyType, setPropertyType] = useState("hotel");
  const [destinationId, setDestinationId] = useState(destinations[0]?.id ?? "");

  useEffect(() => {
    const key = "dolokalo:pending-property-editor";
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return;
      const pending = JSON.parse(raw) as { path?: string; expiresAt?: number };
      const validPath = typeof pending.path === "string" &&
        pending.path.startsWith("/espace-hebergeur/") &&
        pending.path.split("/").length === 3 &&
        !pending.path.includes("..");
      if (validPath && typeof pending.expiresAt === "number" && pending.expiresAt > Date.now()) {
        window.localStorage.removeItem(key);
        router.replace(pending.path!);
      } else {
        window.localStorage.removeItem(key);
      }
    } catch {
      window.localStorage.removeItem(key);
    }
  }, [router]);

  async function createProperty(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setSuccess("");
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) throw new Error("Votre session a expiré. Reconnectez-vous.");
      const destination = destinations.find((item) => item.id === destinationId);
      if (!destination) throw new Error("Choisissez une destination disponible.");

      const suffix = crypto.randomUUID().slice(0, 8);
      const { data: organization, error: orgError } = await supabase
        .from("organizations")
        .insert({
          owner_id: authData.user.id,
          name: businessName.trim(),
          slug: `${slugify(businessName)}-${suffix}`,
          organization_type: "accommodation",
          country_code: destination.country_code,
          default_currency: "XOF",
          status: "draft",
        })
        .select("id,name,status")
        .single();
      if (orgError || !organization) throw orgError ?? new Error("Impossible de créer votre espace professionnel.");

      const { data: property, error: propertyError } = await supabase
        .from("accommodation_properties")
        .insert({
          organization_id: organization.id,
          destination_id: destination.id,
          title: propertyTitle.trim(),
          slug: `${slugify(propertyTitle)}-${suffix}`,
          property_type: propertyType,
          status: "draft",
        })
        .select("id,title,status,destination_id,property_type")
        .single();

      if (propertyError || !property) {
        throw new Error("Votre espace professionnel a été créé, mais l’établissement n’a pas pu être enregistré. Vous pouvez réessayer depuis cette page.");
      }

      setOrganizations((current) => [{ ...organization, properties: [property] }, ...current]);
      setBusinessName(""); setPropertyTitle(""); setOpen(false);
      setSuccess("Votre établissement a été enregistré en brouillon. Vous pourrez compléter ses informations avant publication.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Une erreur est survenue. Réessayez.");
    } finally {
      setBusy(false);
    }
  }

  const statusLabel: Record<string, string> = { draft: "Brouillon", published: "Publié", paused: "En pause", archived: "Archivé" };
  const typeLabel = (value: string) => types.find(([key]) => key === value)?.[1] ?? "Hébergement";

  return (
    <div className="space-y-8">
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ["Établissements", String(organizations.reduce((n, org) => n + org.properties.length, 0)), "Vos fiches hébergement"],
          ["En ligne", String(organizations.reduce((n, org) => n + org.properties.filter((p) => p.status === "published").length, 0)), "Visibles par les voyageurs"],
          ["À compléter", String(organizations.reduce((n, org) => n + org.properties.filter((p) => p.status === "draft").length, 0)), "Brouillons en préparation"],
        ].map(([label, value, hint]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">{label}</p>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{value}</p>
            <p className="mt-1 text-xs text-slate-400">{hint}</p>
          </div>
        ))}
      </section>

      {success && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</p>}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 sm:p-7">
          <div><p className="text-[10px] font-extrabold tracking-[.2em] text-blue-700">VOTRE ACTIVITÉ</p><h2 className="mt-2 text-xl font-bold tracking-tight text-slate-950">Vos établissements</h2><p className="mt-1 text-sm text-slate-500">Gérez les hébergements que vous proposez aux voyageurs.</p></div>
          <button onClick={() => setOpen((value) => !value)} className="rounded-xl bg-[#174bdf] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-700/15 hover:bg-blue-800">{open ? "Fermer le formulaire" : "+ Ajouter un établissement"}</button>
        </div>

        {open && (
          <form onSubmit={createProperty} className="border-b border-slate-100 bg-[#f8faff] p-5 sm:p-7">
            <div className="mb-6"><p className="text-[10px] font-extrabold tracking-[.18em] text-blue-700">NOUVEL ÉTABLISSEMENT / ÉTAPE 1</p><h3 className="mt-2 text-lg font-bold text-slate-950">Commençons par les informations essentielles.</h3><p className="mt-1 text-sm text-slate-500">Ces informations pourront être complétées dans les prochaines étapes.</p></div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-xs font-bold text-slate-700">Nom de votre entreprise ou activité<input required maxLength={100} value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Ex. Maison Sogodogo" className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-normal outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" /></label>
              <label className="text-xs font-bold text-slate-700">Nom de l’établissement<input required maxLength={120} value={propertyTitle} onChange={(e) => setPropertyTitle(e.target.value)} placeholder="Ex. Résidence du Centre" className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-normal outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" /></label>
              <label className="text-xs font-bold text-slate-700">Type d’hébergement<select value={propertyType} onChange={(e) => setPropertyType(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-normal outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10">{types.map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              <label className="text-xs font-bold text-slate-700">Ville de l’établissement<select required value={destinationId} onChange={(e) => setDestinationId(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-normal outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10">{destinations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            </div>
            {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><p className="max-w-md text-xs leading-5 text-slate-500">Votre fiche sera enregistrée en brouillon. Elle ne sera pas visible publiquement tant que vous ne l’aurez pas complétée et publiée.</p><button disabled={busy || destinations.length === 0} className="rounded-xl bg-[#174bdf] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Enregistrement…" : "Créer mon établissement ↗"}</button></div>
          </form>
        )}

        {organizations.length === 0 ? (
          <div className="px-6 py-14 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-2xl text-blue-700">⌂</div><h3 className="mt-4 text-lg font-bold text-slate-900">Votre espace commence ici.</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">Ajoutez votre premier établissement pour préparer sa présentation sur DOLOKALO.</p></div>
        ) : (
          <div className="divide-y divide-slate-100">{organizations.map((org) => <div key={org.id} className="p-5 sm:p-7"><p className="text-xs font-bold text-slate-400">{org.name}</p>{org.properties.length === 0 ? <p className="mt-2 text-sm text-slate-500">Aucun établissement enregistré.</p> : org.properties.map((property) => <div key={property.id} className="mt-3 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4"><div><h3 className="font-bold text-slate-900">{property.title}</h3><p className="mt-1 text-xs text-slate-500">{typeLabel(property.property_type)} · {statusLabel[property.status] ?? property.status}</p><Link href={`/espace-hebergeur/${property.id}`} className="mt-3 inline-flex text-xs font-bold text-blue-700 hover:text-blue-900">Compléter la fiche →</Link></div><span className={property.status === "published" ? "rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700" : "rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700"}>{statusLabel[property.status] ?? property.status}</span></div>)}</div>)}</div>
        )}
      </section>
      <p className="text-xs leading-6 text-slate-400">Les informations et les tarifs affichés aux voyageurs seront ceux que vous aurez réellement renseignés. DOLOKALO ne publie aucun hébergement fictif.</p>
    </div>
  );
}
