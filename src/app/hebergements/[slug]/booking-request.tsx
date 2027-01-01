"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Room = { id: string; name: string; max_guests: number; base_price: number; currency: string };

export default function BookingRequest({
  propertyId,
  rooms,
  initialArrival,
  initialDeparture,
  initialGuests,
}: {
  propertyId: string;
  rooms: Room[];
  initialArrival: string;
  initialDeparture: string;
  initialGuests: number;
}) {
  const router = useRouter();
  const [roomId, setRoomId] = useState(rooms[0]?.id ?? "");
  const [arrival, setArrival] = useState(initialArrival);
  const [departure, setDeparture] = useState(initialDeparture);
  const [guests, setGuests] = useState(String(initialGuests));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const room = rooms.find((item) => item.id === roomId);
  const nights = useMemo(() => {
    if (!arrival || !departure) return 0;
    return Math.round((new Date(departure + "T12:00:00").getTime() - new Date(arrival + "T12:00:00").getTime()) / 86400000);
  }, [arrival, departure]);

  const today = new Date().toISOString().slice(0, 10);
  const guestNumber = Number(guests);
  const validGuests = Number.isInteger(guestNumber) && guestNumber >= 1 && guestNumber <= Math.min(30, room?.max_guests ?? 0);
  const validDates = Boolean(arrival && departure && arrival >= today && nights >= 1 && nights <= 60);
  const canSubmit = Boolean(roomId && validGuests && validDates && !busy);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          roomTypeId: roomId,
          checkIn: arrival,
          checkOut: departure,
          guests: guestNumber,
          guestNote: note,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "La demande n’a pas pu être envoyée.");
      setSuccess("Votre demande a bien été envoyée. Vous pourrez suivre sa confirmation dans votre espace voyageur.");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Une erreur est survenue.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_15px_45px_rgba(15,35,85,.08)] sm:p-6">
      <p className="text-[10px] font-extrabold tracking-[.2em] text-blue-700">VOTRE SÉJOUR</p>
      <h2 className="mt-2 text-xl font-bold text-[#102044]">Faire une demande</h2>
      <p className="mt-2 text-xs leading-5 text-slate-500">Choisissez votre chambre et vos dates. L’établissement devra confirmer votre demande.</p>

      {rooms.length === 0 ? (
        <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Aucune chambre réservable n’est encore proposée.</p>
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-4">
          <label className="block text-xs font-bold text-slate-700">
            Type de chambre
            <select required value={roomId} onChange={(event) => setRoomId(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm">
              {rooms.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.base_price.toLocaleString("fr-FR")} {item.currency}/nuit</option>)}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-bold text-slate-700">
              Arrivée
              <input required type="date" min={today} value={arrival} onChange={(event) => setArrival(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-2 text-sm" />
            </label>
            <label className="block text-xs font-bold text-slate-700">
              Départ
              <input required type="date" min={arrival || today} value={departure} onChange={(event) => setDeparture(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-2 text-sm" />
            </label>
          </div>

          <label className="block text-xs font-bold text-slate-700">
            Nombre de voyageurs
            <input required type="number" min="1" max={Math.min(30, room?.max_guests ?? 30)} value={guests} onChange={(event) => setGuests(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3 text-sm" />
          </label>

          <label className="block text-xs font-bold text-slate-700">
            Message à l’établissement <span className="font-normal text-slate-400">(facultatif)</span>
            <textarea maxLength={1000} rows={3} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Précisions utiles pour votre séjour…" className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm" />
          </label>

          {room && nights > 0 && (
            <div className="rounded-xl bg-blue-50 p-4">
              <p className="text-xs text-blue-800">{nights} nuit(s) · Tarif de base indicatif</p>
              <p className="mt-1 text-lg font-bold text-[#102044]">{(room.base_price * nights).toLocaleString("fr-FR")} {room.currency}</p>
              <p className="mt-1 text-[10px] leading-4 text-slate-500">Le montant final sera calculé selon les tarifs enregistrés pour les dates choisies.</p>
            </div>
          )}

          {nights > 60 && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">La durée maximale d’une demande est de 60 nuits.</p>}
          {nights < 1 && departure && arrival && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">La date de départ doit être postérieure à la date d’arrivée.</p>}
          {!validGuests && guests !== "" && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Le nombre de voyageurs dépasse la capacité de cette chambre.</p>}
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}
          {success && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-xs leading-5 text-emerald-800">{success}</p>}

          <button disabled={!canSubmit} className="h-12 w-full rounded-xl bg-[#174bdf] px-4 text-sm font-bold text-white shadow-lg shadow-blue-600/15 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? "Envoi en cours…" : "Envoyer ma demande ↗"}
          </button>
          <p className="text-center text-[10px] leading-4 text-slate-400">Aucun paiement n’est effectué à cette étape. Les disponibilités seront vérifiées à l’envoi.</p>
        </form>
      )}
    </section>
  );
}
