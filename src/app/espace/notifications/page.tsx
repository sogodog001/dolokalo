import Link from "next/link";
import { redirect } from "next/navigation";
import Brand from "@/components/brand";
import SignOut from "@/components/sign-out";
import NotificationBell from "@/components/notification-bell";
import { createClient } from "@/lib/supabase/server";
import NotificationsList from "./notifications-list";

export const dynamic = "force-dynamic";
export const metadata = { title: "Notifications | DOLOKALO" };

export default async function NotificationsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion?next=/espace/notifications");

  const { count: unreadNotifications } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null);

  const { data, error } = await supabase
    .from("notifications")
    .select("id,type,title,body,read_at,created_at,booking_id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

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
    <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
      <p className="text-[10px] font-extrabold tracking-[.2em] text-blue-700">DOLOKALO / ESPACE VOYAGEUR</p>
      <h1 className="mt-3 text-3xl font-bold tracking-[-.04em] text-[#102044] sm:text-4xl">Notifications</h1>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">Suivez les changements de statut de vos demandes de réservation.</p>
      {error ? <p role="alert" className="mt-8 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Impossible de charger vos notifications pour le moment.</p> : <NotificationsList initialItems={data ?? []} />}
      <div className="mt-8"><Link href="/espace" className="text-sm font-semibold text-slate-500 hover:text-blue-700">← Retour à mon espace</Link></div>
    </div>
  </main>;
}
