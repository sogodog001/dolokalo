"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Property = { id: string; title: string; property_type: string; description: string | null; address_line: string | null; postal_code: string | null; check_in_time: string | null; check_out_time: string | null; status: string };
type Destination = { id: string; name: string; country_code: string | null } | null;
type Room = { id: string; name: string; description: string | null; max_guests: number; bed_configuration: string | null; base_price: number; currency: string; total_units: number; is_active: boolean };

export default function PropertyEditor({ property, destination, initialRooms }: { property: Property; destination: Destination; initialRooms: Room[] }) {
  const supabase = createClient();
  const router = useRouter();
  const [description, setDescription] = useState(property.description ?? "");
  const [address, setAddress] = useState(property.address_line ?? "");
  const [postalCode, setPostalCode] = useState(property.postal_code ?? "");
  const [checkIn, setCheckIn] = useState(property.check_in_time?.slice(0,5) ?? "14:00");
  const [checkOut, setCheckOut] = useState(property.check_out_time?.slice(0,5) ?? "11:00");
  const [rooms, setRooms] = useState(initialRooms);
  const [roomName, setRoomName] = useState("");
  const [capacity, setCapacity] = useState("2");
  const [price, setPrice] = useState("");
  const [units, setUnits] = useState("1");
  const [bed, setBed] = useState("Lit double");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function saveDetails(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const { error: updateError } = await supabase.from("accommodation_properties").update({
      description: description.trim() || null, address_line: address.trim() || null,
      postal_code: postalCode.trim() || null, check_in_time: checkIn, check_out_time: checkOut,
    }).eq("id", property.id);
    setBusy(false);
    if (updateError) { setError(updateError.message); return; }
    setMessage("Les informations de l’établissement ont été enregistrées."); router.refresh();
  }

  async function addRoom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const { data, error: insertError } = await supabase.from("room_types").insert({
      property_id: property.id, name: roomName.trim(), max_guests: Number(capacity),
      base_price: Number(price), currency: ({ ML: "XOF", SN: "XOF", MA: "MAD", TR: "TRY", FR: "EUR", KE: "KES", ZA: "ZAR" } as Record<string, string>)[destination?.country_code ?? ""] ?? "XOF",
      total_units: Number(units), bed_configuration: bed, is_active: true,
    }).select("id,name,description,max_guests,bed_configuration,base_price,currency,total_units,is_active").single();
    setBusy(false);
    if (insertError || !data) { setError(insertError?.message ?? "Impossible d’ajouter cette catégorie de chambre."); return; }
    setRooms((current) => [...current, data]); setRoomName(""); setPrice(""); setUnits("1");
    setMessage("La catégorie de chambre a été ajoutée."); router.refresh();
  }

  return <div className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-6"><p className="text-[10px] font-extrabold tracking-[.18em] text-blue-700">ÉTAPE 2 / PRÉSENTATION</p><h2 className="mt-2 text-xl font-bold text-slate-950">Informations de l’établissement</h2><p className="mt-1 text-sm text-slate-500">{destination?.name ?? "Destination non renseignée"} · Enregistré comme brouillon</p></div>
      <form onSubmit={saveDetails} className="space-y-4">
        <label className="block text-xs font-bold text-slate-700">Description<textarea rows={6} maxLength={3000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Présentez votre établissement, son ambiance et ses services…" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" /></label>
        <label className="block text-xs font-bold text-slate-700">Adresse<input value={address} onChange={(e) => setAddress(e.target.value)} maxLength={250} placeholder="Rue, quartier, repère…" className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 text-sm font-normal outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" /></label>
        <label className="block text-xs font-bold text-slate-700">Code postal (facultatif)<input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} maxLength={30} className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 text-sm font-normal outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-bold text-slate-700">Arrivée à partir de<input type="time" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3 text-sm" /></label>
          <label className="text-xs font-bold text-slate-700">Départ avant<input type="time" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3 text-sm" /></label>
        </div>
        <button disabled={busy} className="rounded-xl bg-[#174bdf] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Enregistrement…" : "Enregistrer les informations"}</button>
      </form>
    </section>

    <section className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <p className="text-[10px] font-extrabold tracking-[.18em] text-blue-700">ÉTAPE 3 / OFFRE</p><h2 className="mt-2 text-xl font-bold text-slate-950">Chambres et tarifs</h2><p className="mt-1 text-sm text-slate-500">Ajoutez les catégories réellement disponibles dans votre établissement.</p>
        <div className="mt-5 space-y-3">{rooms.length ? rooms.map((room) => <div key={room.id} className="rounded-xl border border-slate-200 p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-bold text-slate-900">{room.name}</p><p className="mt-1 text-xs text-slate-500">{room.bed_configuration ?? "Configuration non précisée"} · {room.max_guests} voyageur(s) · {room.total_units} unité(s)</p></div><p className="whitespace-nowrap text-sm font-bold text-slate-900">{Number(room.base_price).toLocaleString("fr-FR")} {room.currency}</p></div></div>) : <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Aucune chambre ajoutée pour le moment.</p>}</div>
        <form onSubmit={addRoom} className="mt-6 space-y-3 border-t border-slate-100 pt-5">
          <h3 className="font-bold text-slate-900">Ajouter une catégorie</h3>
          <label className="block text-xs font-bold text-slate-700">Nom<input required maxLength={100} value={roomName} onChange={(e) => setRoomName(e.target.value)} placeholder="Ex. Chambre standard" className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal" /></label>
          <label className="block text-xs font-bold text-slate-700">Type de couchage<input value={bed} onChange={(e) => setBed(e.target.value)} maxLength={120} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-bold text-slate-700">Voyageurs max.<input required type="number" min="1" max="20" value={capacity} onChange={(e) => setCapacity(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal" /></label>
            <label className="text-xs font-bold text-slate-700">Nombre de chambres<input required type="number" min="1" max="500" value={units} onChange={(e) => setUnits(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal" /></label>
          </div>
          <label className="block text-xs font-bold text-slate-700">Prix par nuit (XOF)<input required type="number" min="1" step="1" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Ex. 25000" className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal" /></label>
          <button disabled={busy} className="w-full rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-800 disabled:opacity-50">{busy ? "Enregistrement…" : "+ Ajouter cette catégorie"}</button>
        </form>
      </div>
    </section>
    {(message || error) && <div className="lg:col-span-2">{error ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p> : <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{message}</p>}</div>}
    <div className="lg:col-span-2 rounded-2xl border border-dashed border-slate-300 bg-white p-5"><p className="font-bold text-slate-900">Prochaine étape : les photos</p><p className="mt-1 text-sm leading-6 text-slate-500">La galerie sera activée après la configuration sécurisée du stockage des images. Votre fiche reste privée et en brouillon jusqu’à sa validation.</p></div>
  </div>;
}
