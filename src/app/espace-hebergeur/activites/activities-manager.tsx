"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import ActivityMediaManager from "./activity-media-manager";

type Organization = { id: string; name: string; country_code: string | null };
type Activity = {
  id: string; organization_id: string; title: string; category: string;
  city: string; address_line: string | null; country_code: string | null;
  duration_minutes: number | null; capacity: number | null; price: number;
  currency: string; status: string; latitude: number | null; longitude: number | null;
};
const categories = [
  ["excursion", "Excursion"], ["loisir", "Loisir"], ["visite", "Visite guidée"],
  ["animation", "Animation"], ["experience", "Expérience"], ["sport", "Sport"],
  ["culture", "Culture"], ["other", "Autre"],
];
const statusNames: Record<string, string> = { draft: "Brouillon", published: "En ligne", paused: "En pause", archived: "Archivée" };
function slugify(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
export default function ActivitiesManager({ organizations, initialActivities }: { organizations: Organization[]; initialActivities: Activity[] }) {
  const supabase = createClient();
  const [activities, setActivities] = useState(initialActivities);
  const [open, setOpen] = useState(initialActivities.length === 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [organizationId, setOrganizationId] = useState(organizations[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("excursion");
  const [description, setDescription] = useState("");
  const [city, setCity] = useState("");
  const [countryCode, setCountryCode] = useState(organizations[0]?.country_code ?? "");
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [duration, setDuration] = useState("");
  const [capacity, setCapacity] = useState("");
  const [price, setPrice] = useState("0");
  const [currency, setCurrency] = useState("XOF");
  const selectedOrganization = organizations.find((item) => item.id === organizationId);

  function chooseOrganization(id: string) {
    setOrganizationId(id);
    setCountryCode(organizations.find((item) => item.id === id)?.country_code ?? "");
  }
  async function createActivity(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      if (!organizationId) throw new Error("Sélectionnez votre établissement ou votre entreprise.");
      const suffix = crypto.randomUUID().slice(0, 8);
      const { data, error: insertError } = await supabase.from("experience_activities").insert({
        organization_id: organizationId, title: title.trim(), slug: `${slugify(title)}-${suffix}`,
        category, description: description.trim() || null, city: city.trim(),
        country_code: countryCode.trim().toUpperCase() || null, address_line: address.trim() || null,
        latitude: latitude ? Number(latitude) : null, longitude: longitude ? Number(longitude) : null,
        duration_minutes: duration ? Number(duration) : null, capacity: capacity ? Number(capacity) : null,
        price: Number(price), currency, status: "draft",
      }).select("id,organization_id,title,category,city,address_line,country_code,duration_minutes,capacity,price,currency,status,latitude,longitude").single();
      if (insertError || !data) throw insertError ?? new Error("L’activité n’a pas pu être enregistrée.");
      setActivities((current) => [data as Activity, ...current]);
      setTitle(""); setDescription(""); setCity(""); setAddress(""); setLatitude(""); setLongitude("");
      setDuration(""); setCapacity(""); setPrice("0"); setOpen(false);
      setNotice("Votre activité a été enregistrée en brouillon.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Une erreur est survenue.");
    } finally { setBusy(false); }
  }
  async function changeStatus(activity: Activity) {
    setError(""); setNotice("");
    const next = activity.status === "published" ? "paused" : "published";
    if (next === "published") {
      if (!activity.city.trim() || !activity.country_code?.trim()) {
        setError("Avant la publication, renseignez la ville et le pays de l’activité.");
        return;
      }
      if (!activity.address_line?.trim() && (activity.latitude == null || activity.longitude == null)) {
        setError("Ajoutez une adresse ou un point de rendez-vous, ou les coordonnées GPS complètes.");
        return;
      }
    }
    setBusy(true);
    const { error: updateError } = await supabase.from("experience_activities").update({ status: next, updated_at: new Date().toISOString() }).eq("id", activity.id);
    setBusy(false);
    if (updateError) { setError(updateError.message); return; }
    setActivities((current) => current.map((item) => item.id === activity.id ? { ...item, status: next } : item));
    setNotice(next === "published" ? "L’activité est maintenant en ligne." : "L’activité a été mise en pause.");
  }
  const counts = useMemo(() => ({
    online: activities.filter((item) => item.status === "published").length,
    total: activities.length,
    drafts: activities.filter((item) => item.status === "draft").length,
  }), [activities]);
  const field = "mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";
  const label = "block text-xs font-bold text-slate-700";
  return <div className="space-y-7">
    <section className="grid gap-3 sm:grid-cols-3">
      {[[ "Activités en ligne", counts.online, "Visibles dans le catalogue" ], ["Toutes les activités", counts.total, "Votre catalogue professionnel"], ["Brouillons", counts.drafts, "À compléter ou publier"]].map(([name, value, hint]) => <div key={String(name)} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-semibold text-slate-500">{name}</p><p className="mt-2 text-3xl font-bold tracking-tight text-slate-950">{value}</p><p className="mt-1 text-xs text-slate-400">{hint}</p></div>)}
    </section>
    {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 sm:p-7">
        <div><p className="text-[10px] font-extrabold tracking-[.2em] text-blue-700">OFFREZ PLUS D’EXPÉRIENCES</p><h2 className="mt-2 text-xl font-bold text-slate-950">Vos activités</h2><p className="mt-1 text-sm text-slate-500">Excursions, loisirs, visites, animations et expériences.</p></div>
        <button type="button" onClick={() => setOpen((value) => !value)} className="rounded-xl bg-[#174bdf] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-700/15 hover:bg-blue-800">{open ? "Fermer" : "+ Ajouter une activité"}</button>
      </div>
      {open && <form onSubmit={createActivity} className="space-y-6 border-b border-slate-100 bg-[#f8faff] p-5 sm:p-7">
        <div><p className="text-[10px] font-extrabold tracking-[.18em] text-blue-700">NOUVELLE ACTIVITÉ / INFORMATIONS</p><h3 className="mt-2 text-lg font-bold text-slate-950">Présentez l’expérience proposée.</h3><p className="mt-1 text-sm text-slate-500">L’activité sera enregistrée en brouillon. Vous pourrez la publier après vérification.</p></div>
        <div className="grid gap-4 md:grid-cols-2">
          <label className={label}>Établissement / entreprise<select required value={organizationId} onChange={(e) => chooseOrganization(e.target.value)} className={field}><option value="">Choisir une organisation</option>{organizations.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}</select></label>
          <label className={label}>Nom de l’activité<input required minLength={3} maxLength={180} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Découverte de la vieille ville" className={field}/></label>
          <label className={label}>Catégorie<select value={category} onChange={(e) => setCategory(e.target.value)} className={field}>{categories.map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></label>
          <label className={label}>Durée (minutes)<input type="number" min="1" max="10080" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="Ex. 120" className={field}/></label>
        </div>
        <label className={label}>Description<textarea rows={4} maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Décrivez le programme, ce qui est inclus et les informations utiles aux participants…" className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-normal outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"/></label>
        <div className="rounded-2xl border border-blue-100 bg-white p-4 sm:p-5">
          <div className="mb-4"><p className="text-[10px] font-extrabold tracking-[.18em] text-blue-700">LOCALISATION</p><h4 className="mt-1 font-bold text-slate-900">Où se déroule cette activité ?</h4><p className="mt-1 text-xs leading-5 text-slate-500">La localisation de l’activité peut être différente de l’adresse de votre établissement.</p></div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className={label}>Ville<input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ex. Bamako" className={field}/></label>
            <label className={label}>Code pays (ISO, 2 lettres)<input maxLength={2} value={countryCode} onChange={(e) => setCountryCode(e.target.value.toUpperCase())} placeholder="ML" className={field}/></label>
            <label className={label + " md:col-span-2"}>Adresse, quartier ou point de rendez-vous<input value={address} onChange={(e) => setAddress(e.target.value)} maxLength={250} placeholder="Adresse précise, quartier ou lieu de rencontre" className={field}/></label>
            <label className={label}>Latitude (facultatif)<input type="number" step="any" min="-90" max="90" value={latitude} onChange={(e) => setLatitude(e.target.value)} placeholder="Ex. 12.6392" className={field}/></label>
            <label className={label}>Longitude (facultatif)<input type="number" step="any" min="-180" max="180" value={longitude} onChange={(e) => setLongitude(e.target.value)} placeholder="Ex. -8.0029" className={field}/></label>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <label className={label}>Capacité maximale<input type="number" min="1" max="100000" value={capacity} onChange={(e) => setCapacity(e.target.value)} placeholder="Participants" className={field}/></label>
          <label className={label}>Prix par personne<input required type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className={field}/></label>
          <label className={label}>Devise<select value={currency} onChange={(e) => setCurrency(e.target.value)} className={field}>{["XOF","EUR","USD","MAD","GBP","KES","GHS"].map((value) => <option key={value}>{value}</option>)}</select></label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4"><p className="max-w-xl text-xs leading-5 text-slate-500">Vous pourrez compléter les photos, les horaires et les modalités de réservation dans les prochaines étapes.</p><button disabled={busy || !organizations.length} className="rounded-xl bg-[#174bdf] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Enregistrement…" : "Enregistrer le brouillon ↗"}</button></div>
      </form>}
      {activities.length === 0 ? <div className="px-6 py-14 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-2xl text-blue-700">✦</div><h3 className="mt-4 text-lg font-bold text-slate-900">Votre catalogue d’activités commence ici.</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">Ajoutez une excursion, une visite, une animation ou une expérience pour les voyageurs.</p></div> : <div className="divide-y divide-slate-100">{activities.map((activity) => <article key={activity.id} className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6"><div className="min-w-0"><h3 className="font-bold text-slate-900">{activity.title}</h3><p className="mt-1 text-xs text-slate-500">{categories.find(([key]) => key === activity.category)?.[1] ?? "Activité"} · {activity.city}{activity.country_code ? `, ${activity.country_code}` : ""}</p><p className="mt-1 text-xs text-slate-500">{activity.price} {activity.currency}{activity.duration_minutes ? ` · ${activity.duration_minutes} min` : ""}{activity.capacity ? ` · ${activity.capacity} participants max.` : ""}</p><p className="mt-1 text-xs text-slate-400">{organizations.find((org) => org.id === activity.organization_id)?.name ?? "Organisation"}</p></div><div className="flex items-center gap-3"><span className={activity.status === "published" ? "rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700" : "rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700"}>{statusNames[activity.status] ?? activity.status}</span><button type="button" disabled={busy || activity.status === "archived"} onClick={() => changeStatus(activity)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-200 hover:text-blue-700 disabled:opacity-50">{activity.status === "published" ? "Mettre en pause" : "Publier"}</button></div><ActivityMediaManager activityId={activity.id} /></article>)}</div>}
    </section>
    {!organizations.length && <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Créez d’abord votre organisation professionnelle avant d’ajouter une activité.</p>}
  </div>;
}
