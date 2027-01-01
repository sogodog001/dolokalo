import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Brand from "@/components/brand";
import SignOut from "@/components/sign-out";
import NotificationBell from "@/components/notification-bell";

export const metadata = { title: "Mon espace | DOLOKALO" };

export default async function Espace() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");

  const displayName = user.user_metadata?.display_name || user.email?.split("@")[0] || "Membre";
  const { count: unreadNotifications } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null);

  return <main className="shell">
    <nav className="nav"><Brand /><div style={{ display: "flex", alignItems: "center", gap: 12 }}><NotificationBell initialCount={unreadNotifications ?? 0} /><SignOut /></div></nav>
    <section className="dashboard">
      <div className="eyebrow"><span className="eyedot" /> ESPACE PERSONNEL</div>
      <h1 style={{ fontSize: 42, letterSpacing: -2, color: "#0B1B4B", margin: "22px 0 8px" }}>Bienvenue, {displayName}.</h1>
      <p className="muted">Retrouvez vos séjours et gérez votre expérience DOLOKALO depuis votre espace personnel.</p>
      <div className="dash-panel" style={{ marginTop: 30 }}>
        <div className="visual-label">VOTRE COMPTE</div>
        <h2 style={{ color: "#0B1B4B", margin: "10px 0" }}>Vous êtes connecté.</h2>
        <p className="muted">Adresse e-mail : {user.email}</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 22 }}>
          <Link href="/espace/reservations" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "12px 18px", borderRadius: 12, background: "#174bdf", color: "#fff", fontWeight: 700, fontSize: 13 }}>Mes réservations ↗</Link>
          <Link href="/espace/notifications" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "12px 18px", borderRadius: 12, border: "1px solid #dbe3f0", color: "#174bdf", fontWeight: 700, fontSize: 13 }}>Notifications {unreadNotifications ? `(${unreadNotifications})` : ""} ↗</Link>
          <Link href="/hebergements" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "12px 18px", borderRadius: 12, border: "1px solid #dbe3f0", color: "#174bdf", fontWeight: 700, fontSize: 13 }}>Explorer les hébergements</Link>
        </div>
      </div>
    </section>
  </main>;
}
