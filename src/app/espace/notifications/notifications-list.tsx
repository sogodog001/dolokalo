"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Notification = {
  id: string;
  type: string;
  title: string;
  body: string;
  read_at: string | null;
  created_at: string;
  booking_id: string | null;
};

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function NotificationsList({ initialItems }: { initialItems: Notification[] }) {
  const [items, setItems] = useState(initialItems);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const unread = items.filter((item) => !item.read_at).length;

  async function markRead(id: string) {
    setBusy(id);
    setError("");
    const { error: updateError } = await createClient()
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", id);
    setBusy("");
    if (updateError) {
      setError("Impossible de mettre à jour cette notification. Réessayez.");
      return;
    }
    setItems((current) => current.map((item) => item.id === id ? { ...item, read_at: new Date().toISOString() } : item));
  }

  async function markAllRead() {
    const ids = items.filter((item) => !item.read_at).map((item) => item.id);
    if (!ids.length) return;
    setBusy("all");
    setError("");
    const { error: updateError } = await createClient()
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .in("id", ids);
    setBusy("");
    if (updateError) {
      setError("Impossible de mettre à jour les notifications. Réessayez.");
      return;
    }
    const now = new Date().toISOString();
    setItems((current) => current.map((item) => item.read_at ? item : { ...item, read_at: now }));
  }

  return <section className="mt-8">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-slate-500">{unread} notification{unread > 1 ? "s" : ""} non lue{unread > 1 ? "s" : ""}</p>
      {unread > 0 && <button type="button" disabled={busy === "all"} onClick={() => void markAllRead()} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-50 disabled:opacity-50">{busy === "all" ? "Mise à jour…" : "Tout marquer comme lu"}</button>}
    </div>
    {error && <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
    {items.length === 0 ? <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
      <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-blue-50 text-blue-700"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg></div>
      <h2 className="mt-5 text-lg font-bold text-[#102044]">Vous êtes à jour.</h2>
      <p className="mt-2 text-sm text-slate-500">Les mises à jour de vos réservations apparaîtront ici.</p>
    </div> : <div className="space-y-3">
      {items.map((item, index) => <article key={item.id} style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }} className={"motion-enter rounded-2xl border bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md " + (item.read_at ? "border-slate-200" : "border-blue-200 ring-1 ring-blue-100")}>
        <div className="flex items-start gap-4">
          <div className={"mt-1 grid size-10 shrink-0 place-items-center rounded-xl " + (item.read_at ? "bg-slate-100 text-slate-500" : "bg-blue-50 text-blue-700")}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-[#102044]">{item.title}</h2>
              {!item.read_at && <span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700">Nouveau</span>}
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600">{item.body}</p>
            <p className="mt-3 text-xs text-slate-400">{dateLabel(item.created_at)}</p>
            {item.booking_id && <p className="mt-1 text-[11px] text-slate-400">Réservation · {item.booking_id.slice(0, 8).toUpperCase()}</p>}
          </div>
          {!item.read_at && <button type="button" disabled={busy === item.id || busy === "all"} onClick={() => void markRead(item.id)} className="shrink-0 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600 hover:border-blue-200 hover:text-blue-700 disabled:opacity-50">{busy === item.id ? "…" : "Marquer lu"}</button>}
        </div>
      </article>)}
    </div>}
  </section>;
}
