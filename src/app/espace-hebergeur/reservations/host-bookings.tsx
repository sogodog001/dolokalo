"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Booking = {
  id:string; property_id:string; room_type_id:string; guest_user_id:string;
  check_in:string; check_out:string; guests:number; currency:string;
  total_amount:number; status:string; guest_note:string|null; created_at:string;
  property_title:string; room_name:string; guest_name:string; guest_phone:string|null;
};
const labels:Record<string,string> = { pending:"En attente", confirmed:"Confirmée", rejected:"Refusée", cancelled:"Annulée", completed:"Terminée" };
const styles:Record<string,string> = {
  pending:"bg-amber-50 text-amber-700 ring-amber-200",
  confirmed:"bg-emerald-50 text-emerald-700 ring-emerald-200",
  rejected:"bg-rose-50 text-rose-700 ring-rose-200",
  cancelled:"bg-slate-100 text-slate-600 ring-slate-200",
  completed:"bg-blue-50 text-blue-700 ring-blue-200",
};
const filters = [{value:"all",label:"Toutes"},{value:"pending",label:"En attente"},{value:"confirmed",label:"Confirmées"},{value:"completed",label:"Terminées"},{value:"rejected",label:"Refusées"}];

function date(value:string) { return new Date(value+"T12:00:00").toLocaleDateString("fr-FR",{day:"numeric",month:"short",year:"numeric"}); }
function money(value:number,currency:string) { return new Intl.NumberFormat("fr-FR",{style:"currency",currency:currency.trim()}).format(Number(value)); }

export default function HostBookings({initialBookings,initialError}:{initialBookings:Booking[];initialError:string}) {
  const supabase=createClient();
  const [bookings,setBookings]=useState(initialBookings);
  const [filter,setFilter]=useState("all");
  const [busy,setBusy]=useState("");
  const [error,setError]=useState(initialError);
  const [message,setMessage]=useState("");
  const [selected,setSelected]=useState<string|null>(null);
  const counts=useMemo(()=>({all:bookings.length,pending:bookings.filter(b=>b.status==="pending").length,confirmed:bookings.filter(b=>b.status==="confirmed").length,completed:bookings.filter(b=>b.status==="completed").length,rejected:bookings.filter(b=>b.status==="rejected").length}),[bookings]);
  const visible=bookings.filter(b=>filter==="all"||b.status===filter);

  async function updateStatus(id:string,status:"confirmed"|"rejected"|"completed") {
    setBusy(id);setError("");setMessage("");
    const {error:updateError}=await supabase.from("bookings").update({status,updated_at:new Date().toISOString()}).eq("id",id);
    setBusy("");
    if(updateError){setError(updateError.message);return;}
    setBookings(current=>current.map(b=>b.id===id?{...b,status}:b));
    setMessage("Le statut de la réservation a été mis à jour.");
  }

  return <div className="space-y-5">
    <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
      {[["Demandes reçues",counts.all,"Toutes les réservations"],["À traiter",counts.pending,"En attente de réponse"],["Confirmées",counts.confirmed,"Séjours acceptés"],["Terminées",counts.completed,"Séjours clôturés"]].map(([title,value,sub])=><div key={String(title)} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-semibold text-slate-500">{title}</p><p className="mt-2 text-3xl font-bold tracking-tight text-[#102044]">{value}</p><p className="mt-1 text-[11px] text-slate-400">{sub}</p></div>)}
    </div>
    {error&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    {message&&<p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{message}</p>}
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold text-slate-950">Demandes de réservation</h2><p className="mt-1 text-xs text-slate-500">Les informations affichées proviennent des réservations enregistrées.</p></div><span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">{visible.length} résultat(s)</span></div>
      <div className="mt-5 flex gap-2 overflow-x-auto pb-1">{filters.map(item=><button key={item.value} type="button" onClick={()=>setFilter(item.value)} className={filter===item.value?"shrink-0 rounded-full bg-[#102b69] px-4 py-2 text-xs font-bold text-white":"shrink-0 rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:border-blue-200 hover:text-blue-700"}>{item.label} <span className="ml-1 opacity-70">{counts[item.value as keyof typeof counts]}</span></button>)}</div></div>
      {visible.length===0?<div className="px-6 py-16 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-700"><svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h3"/></svg></div><h3 className="mt-4 text-base font-bold text-slate-900">{bookings.length===0?"Aucune réservation pour le moment":"Aucun résultat dans cette catégorie"}</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{bookings.length===0?"Les nouvelles demandes de séjour apparaîtront ici dès qu’un voyageur réservera l’un de vos hébergements.":"Essayez un autre filtre pour retrouver vos réservations."}</p></div>:
      <div className="divide-y divide-slate-100">{visible.map(booking=><article key={booking.id} className="p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-extrabold tracking-[.16em] text-blue-700">{booking.property_title}</p><h3 className="mt-1 text-base font-bold text-slate-950">{booking.guest_name}</h3><p className="mt-1 text-xs text-slate-500">{booking.room_name} · {booking.guests} voyageur(s)</p></div><span className={"rounded-full px-3 py-1.5 text-[11px] font-bold ring-1 "+(styles[booking.status]??styles.pending)}>{labels[booking.status]??booking.status}</span></div>
      <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3"><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Arrivée</p><p className="mt-1 text-sm font-bold text-slate-800">{date(booking.check_in)}</p></div><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Départ</p><p className="mt-1 text-sm font-bold text-slate-800">{date(booking.check_out)}</p></div><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Montant total</p><p className="mt-1 text-sm font-bold text-slate-800">{money(booking.total_amount,booking.currency)}</p></div></div>
      {selected===booking.id&&<div className="mt-4 rounded-xl border border-slate-200 p-4"><p className="text-xs font-bold text-slate-700">Détails du voyageur</p><p className="mt-2 text-sm text-slate-600">Nom : {booking.guest_name}</p>{booking.guest_phone&&<p className="mt-1 text-sm text-slate-600">Téléphone : {booking.guest_phone}</p>}<p className="mt-2 text-sm text-slate-600">Demande reçue le {new Date(booking.created_at).toLocaleString("fr-FR")}</p>{booking.guest_note&&<p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-600">Note : {booking.guest_note}</p>}</div>}
      <div className="mt-4 flex flex-wrap items-center gap-2"><button type="button" onClick={()=>setSelected(selected===booking.id?null:booking.id)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50">{selected===booking.id?"Masquer les détails":"Voir les détails"}</button>{booking.status==="pending"&&<><button type="button" disabled={busy===booking.id} onClick={()=>void updateStatus(booking.id,"confirmed")} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50">{busy===booking.id?"Mise à jour…":"Confirmer"}</button><button type="button" disabled={busy===booking.id} onClick={()=>void updateStatus(booking.id,"rejected")} className="rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50">Refuser</button></>}{booking.status==="confirmed"&&<button type="button" disabled={busy===booking.id} onClick={()=>void updateStatus(booking.id,"completed")} className="rounded-xl border border-blue-200 px-4 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-50 disabled:opacity-50">Marquer comme terminée</button>}</div>
      </article>)}</div>}
    </section>
  </div>;
}
