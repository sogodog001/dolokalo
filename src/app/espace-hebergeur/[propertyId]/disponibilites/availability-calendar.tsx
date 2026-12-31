"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Room = { id: string; name: string; total_units: number; base_price: number; currency: string };
type Day = { id?: string; room_type_id: string; stay_date: string; available_units: number; nightly_price: number | null; is_closed: boolean };
const weekdays = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const dateKey = (d: Date) => [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");

export default function AvailabilityCalendar({ propertyId, rooms }: { propertyId: string; rooms: Room[] }) {
  const supabase = createClient();
  const [roomId, setRoomId] = useState(rooms[0]?.id ?? "");
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [entries, setEntries] = useState<Day[]>([]);
  const [selected, setSelected] = useState("");
  const [units, setUnits] = useState("1");
  const [price, setPrice] = useState("");
  const [closed, setClosed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const room = rooms.find((r) => r.id === roomId);
  const firstOffset = (month.getDay() + 6) % 7;
  const daysCount = new Date(month.getFullYear(), month.getMonth()+1, 0).getDate();
  const cells = useMemo(() => [...Array(firstOffset).fill(null), ...Array.from({length:daysCount},(_,i)=>i+1)], [firstOffset,daysCount]);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!roomId) { setEntries([]); return; }
      const start = dateKey(month);
      const end = dateKey(new Date(month.getFullYear(),month.getMonth()+1,0));
      const { data, error: loadError } = await supabase.from("room_availability").select("id,room_type_id,stay_date,available_units,nightly_price,is_closed").eq("room_type_id",roomId).gte("stay_date",start).lte("stay_date",end);
      if (!active) return;
      if (loadError) setError(loadError.message); else setEntries((data ?? []) as Day[]);
    }
    void load();
    return () => { active = false; };
  }, [roomId,month]);

  function chooseDay(day: number) {
    const key = dateKey(new Date(month.getFullYear(),month.getMonth(),day));
    const entry = entries.find((item)=>item.stay_date===key);
    setSelected(key);
    setUnits(String(entry?.available_units ?? room?.total_units ?? 1));
    setPrice(entry?.nightly_price == null ? "" : String(entry.nightly_price));
    setClosed(entry?.is_closed ?? false);
    setMessage(""); setError("");
  }

  async function saveDay(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!room || !selected) return;
    const count = Number(units);
    const rate = price.trim() === "" ? null : Number(price);
    if (!Number.isInteger(count) || count < 0 || count > room.total_units) { setError("Le nombre disponible doit être compris entre 0 et le nombre total d’unités."); return; }
    if (rate !== null && (!Number.isFinite(rate) || rate < 0)) { setError("Saisissez un tarif valide."); return; }
    setBusy(true); setError(""); setMessage("");
    const payload = { room_type_id: roomId, stay_date: selected, available_units: closed ? 0 : count, nightly_price: rate, is_closed: closed };
    const { data, error: saveError } = await supabase.from("room_availability").upsert(payload,{onConflict:"room_type_id,stay_date"}).select("id,room_type_id,stay_date,available_units,nightly_price,is_closed").single();
    setBusy(false);
    if (saveError || !data) { setError(saveError?.message ?? "Enregistrement impossible."); return; }
    setEntries((current)=>[...current.filter((item)=>item.stay_date!==selected),data as Day]);
    setMessage("Disponibilité enregistrée.");
  }

  if (!rooms.length) return <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center"><h2 className="text-lg font-bold">Aucune catégorie de chambre</h2><p className="mt-2 text-sm text-slate-500">Ajoutez d’abord une catégorie de chambre dans la fiche de votre établissement.</p></section>;

  return <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold text-slate-500">CALENDRIER</p><h2 className="mt-1 text-xl font-bold capitalize">{month.toLocaleDateString("fr-FR",{month:"long",year:"numeric"})}</h2></div><div className="flex gap-2"><button type="button" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">←</button><button type="button" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">→</button></div></div>
      <label className="mt-5 block text-xs font-bold text-slate-700">Catégorie de chambre<select value={roomId} onChange={(e)=>{setRoomId(e.target.value);setSelected("");}} className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm">{rooms.map((r)=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
      <div className="mt-6 grid grid-cols-7 gap-1.5">{weekdays.map((d)=><div key={d} className="py-2 text-center text-[11px] font-bold text-slate-400">{d}</div>)}{cells.map((day,i)=>day===null?<div key={"blank-"+i}/>:<button type="button" key={day} onClick={()=>chooseDay(day)} className={`min-h-20 rounded-xl border p-2 text-left transition ${selected===dateKey(new Date(month.getFullYear(),month.getMonth(),day))?"border-blue-600 bg-blue-50 ring-2 ring-blue-100":"border-slate-100 bg-white hover:border-blue-200"}`}><span className="text-sm font-bold">{day}</span>{(()=>{const item=entries.find((e)=>e.stay_date===dateKey(new Date(month.getFullYear(),month.getMonth(),day)));return item?<span className={`mt-2 block text-[10px] font-semibold ${item.is_closed||item.available_units===0?"text-red-600":"text-emerald-700"}`}>{item.is_closed?"Fermé":item.available_units+" disponible(s)"}</span>:<span className="mt-2 block text-[10px] text-slate-400">À définir</span>;})()}</button>)}</div>
      <p className="mt-4 text-xs text-slate-400">Sélectionnez une date pour définir son statut et son tarif. Les dates non configurées restent sans disponibilité confirmée.</p>
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <p className="text-xs font-bold tracking-wider text-blue-700">RÉGLAGES DU JOUR</p>
      {selected ? <><h2 className="mt-2 text-xl font-bold">{new Date(selected+"T12:00:00").toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})}</h2><form onSubmit={saveDay} className="mt-5 space-y-4">
        <label className="block text-xs font-bold text-slate-700">Unités disponibles<input type="number" min="0" max={room?.total_units ?? 1} value={units} onChange={(e)=>setUnits(e.target.value)} disabled={closed} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm disabled:bg-slate-50"/></label>
        <label className="block text-xs font-bold text-slate-700">Tarif par nuit ({room?.currency})<input type="number" min="0" step="1" value={price} onChange={(e)=>setPrice(e.target.value)} placeholder={String(room?.base_price ?? "")} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm"/></label>
        <label className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm font-semibold"><input type="checkbox" checked={closed} onChange={(e)=>setClosed(e.target.checked)} className="h-4 w-4"/> Fermer cette date aux réservations</label>
        <button disabled={busy} className="w-full rounded-xl bg-[#174bdf] px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{busy?"Enregistrement…":"Enregistrer cette date"}</button>
      </form></>:<div className="mt-6 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">Choisissez une date dans le calendrier pour modifier ses disponibilités.</div>}
      {error&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}{message&&<p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
    </section>
  </div>;
}
