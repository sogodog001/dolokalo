import Link from "next/link";
import { redirect } from "next/navigation";
import Brand from "@/components/brand";
import SignOut from "@/components/sign-out";
import NotificationBell from "@/components/notification-bell";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mes réservations | DOLOKALO" };

const statusLabels: Record<string, string> = {
  pending: "En attente de confirmation",
  confirmed: "Confirmée",
  cancelled: "Annulée",
  rejected: "Refusée",
  completed: "Terminée",
};

const statusStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800 ring-amber-200",
  confirmed: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  cancelled: "bg-slate-100 text-slate-600 ring-slate-200",
  rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  completed: "bg-blue-50 text-blue-800 ring-blue-200",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(value + "T00:00:00Z"));
}

function formatAmount(value: number, currency: string) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: currency.trim() || "XOF", maximumFractionDigits: 0 }).format(value);
}

export default async function MyBookingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion?next=/espace/reservations");

  const { count: unreadNotifications } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null);

  const { data: bookings, error } = await supabase
    .from("bookings")
    .select("id,property_id,room_type_id,check_in,check_out,guests,currency,total_amount,status,created_at")
    .eq("guest_user_id", user.id)
    .order("created_at", { ascending: false });

  const rows = bookings ?? [];
  const propertyIds = [...new Set(rows.map((booking) => booking.property_id))];
  const roomIds = [...new Set(rows.map((booking) => booking.room_type_id))];

  const [propertyResult, roomResult] = await Promise.all([
    propertyIds.length
      ? supabase.from("accommodation_properties").select("id,title,slug").in("id", propertyIds)
      : Promise.resolve({ data: [], error: null }),
    roomIds.length
      ? supabase.from("room_types").select("id,name").in("id", roomIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const properties = propertyResult.data ?? [];
  const rooms = roomResult.data ?? [];

  return <main className="min-h-screen bg-[#f6f8fc] text-slate-900">
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link href="/"><Brand /></Link>
        <div className="flex items-center gap-5">
          <NotificationBell initialCount={unreadNotifications ?? 0} />
          <Link href="/espace" className="text-sm font-semibold text-blue-700 hover:text-blue-900">Mon espace</Link>
          <SignOut />
        </div>
      </div>
    </header>
    <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
      <p className="text-[10px] font-extrabold tracking-[.2em] text-blue-700">DOLOKALO / ESPACE VOYAGEUR</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-[-.04em] text-[#102044] sm:text-4xl">Mes réservations</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">Retrouvez vos demandes de séjour et suivez leur confirmation par les établissements.</p>
        </div>
        <Link href="/hebergements" className="rounded-xl bg-[#174bdf] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#103ab7]">Explorer les hébergements ↗</Link>
      </div>

      {error ? <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">Impossible de charger vos réservations pour le moment. Veuillez réessayer plus tard.</div> : rows.length === 0 ? (
        <section className="mt-9 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-blue-50 text-2xl text-blue-700">⌂</div>
          <h2 className="mt-5 text-xl font-bold text-[#102044]">Votre prochain séjour commence ici.</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-slate-500">Vous n’avez pas encore envoyé de demande de réservation. Explorez les destinations et trouvez un hébergement qui vous correspond.</p>
          <Link href="/hebergements" className="mt-6 inline-flex rounded-xl bg-[#174bdf] px-5 py-3 text-sm font-semibold text-white hover:bg-[#103ab7]">Découvrir les hébergements ↗</Link>
        </section>
      ) : (
        <section className="mt-9 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#102044]">Historique de vos demandes</h2>
            <span className="text-xs text-slate-500">{rows.length} réservation{rows.length > 1 ? "s" : ""}</span>
          </div>
          {rows.map((booking) => {
            const property = properties.find((item) => item.id === booking.property_id);
            const room = rooms.find((item) => item.id === booking.room_type_id);
            const status = booking.status || "pending";
            return <article key={booking.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold tracking-[.16em] text-slate-400">RÉSERVATION · {booking.id.slice(0, 8).toUpperCase()}</p>
                  <h3 className="mt-2 text-lg font-bold text-[#102044]">{property?.title ?? "Hébergement"}</h3>
                  <p className="mt-1 text-sm text-slate-500">{room?.name ?? "Chambre"} · {booking.guests} voyageur{booking.guests > 1 ? "s" : ""}</p>
                </div>
                <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${statusStyles[status] ?? "bg-slate-100 text-slate-700 ring-slate-200"}`}>{statusLabels[status] ?? "Statut en cours de mise à jour"}</span>
              </div>
              <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
                <div><p className="text-[10px] font-bold tracking-wider text-slate-400">ARRIVÉE</p><p className="mt-1 text-sm font-semibold text-slate-800">{formatDate(booking.check_in)}</p></div>
                <div><p className="text-[10px] font-bold tracking-wider text-slate-400">DÉPART</p><p className="mt-1 text-sm font-semibold text-slate-800">{formatDate(booking.check_out)}</p></div>
                <div><p className="text-[10px] font-bold tracking-wider text-slate-400">MONTANT ESTIMÉ</p><p className="mt-1 text-sm font-semibold text-slate-800">{formatAmount(Number(booking.total_amount), booking.currency)}</p></div>
              </div>
              {property?.slug ? <div className="mt-4"><Link href={`/hebergements/${property.slug}`} className="text-xs font-bold text-blue-700 hover:text-blue-900">Consulter l’hébergement ↗</Link></div> : null}
              {status === "pending" ? <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-900">Votre demande a été transmise. L’établissement doit encore confirmer la disponibilité. Aucun paiement n’est effectué à cette étape.</p> : null}
            </article>;
          })}
        </section>
      )}
      <div className="mt-8"><Link href="/espace" className="text-sm font-semibold text-slate-500 hover:text-blue-700">← Retour à mon espace</Link></div>
    </div>
  </main>;
}
