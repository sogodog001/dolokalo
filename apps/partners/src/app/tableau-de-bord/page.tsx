import Link from "next/link";

const navigation = [
  { label: "Vue d’ensemble", href: "/tableau-de-bord", icon: "◫" },
  { label: "Mes établissements", href: "/etablissements", icon: "⌂" },
  { label: "Hôtels & chambres", href: "/hotels", icon: "▤" },
  { label: "Restaurants & menus", href: "/restaurants", icon: "♧" },
  { label: "Activités", href: "/activites", icon: "✧" },
  { label: "Réservations", href: "/reservations", icon: "▣" },
  { label: "Équipe", href: "/equipe", icon: "♙" },
  { label: "Revenus & paiements", href: "/finances", icon: "◉" },
  { label: "Paramètres", href: "/parametres", icon: "⚙" },
];

const stats = [
  ["Établissements", "0", "À configurer"],
  ["Réservations", "0", "Aucune réservation"],
  ["Offres publiées", "0", "En attente de publication"],
  ["Revenus", "—", "Données à connecter"],
];

export default function PartnersDashboard() {
  return (
    <div className="dashboard">
      <aside className="side">
        <Link className="brand" href="/">DOLOKALO<small>PARTNERS</small></Link>
        <div style={{ margin: "34px 12px 12px", color: "#8ea5d4", fontSize: 10, letterSpacing: 2, fontWeight: 800 }}>ESPACE PROFESSIONNEL</div>
        <nav>
          {navigation.map((item, index) => (
            <Link className={index === 0 ? "active" : ""} href={item.href} key={item.href}>
              <span style={{ display: "inline-block", width: 25 }}>{item.icon}</span>{item.label}
            </Link>
          ))}
        </nav>
        <div style={{ marginTop: 35, padding: 14, border: "1px solid #344a75", borderRadius: 14, color: "#b8c8e9", fontSize: 12, lineHeight: 1.6 }}>
          <strong style={{ color: "white" }}>Besoin d’aide ?</strong><br />
          Retrouvez l’assistance et les réponses à vos questions.
          <div style={{ marginTop: 9 }}><Link href="/contact" style={{ color: "white", textDecoration: "underline" }}>Contacter DOLOKALO</Link></div>
        </div>
      </aside>
      <main className="main">
        <div className="topline">
          <div>
            <div className="eyebrow">VOTRE ESPACE PROFESSIONNEL</div>
            <h1 style={{ marginTop: 8 }}>Vue d’ensemble</h1>
            <p style={{ color: "#667085", margin: "8px 0 0" }}>Bienvenue dans votre espace DOLOKALO PARTNERS.</p>
          </div>
          <Link className="btn" href="/etablissements/nouveau">＋ Ajouter un établissement</Link>
        </div>
        <section className="stats">
          {stats.map(([label, value, note]) => (
            <article className="stat" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
              <span>{note}</span>
            </article>
          ))}
        </section>
        <section className="panel">
          <h2>Commencez par configurer votre espace</h2>
          <p style={{ color: "#667085", lineHeight: 1.7, maxWidth: 720 }}>
            Avant de recevoir des réservations, ajoutez les informations de votre entreprise et créez la fiche de votre premier établissement. Vous pourrez ensuite compléter vos chambres, menus ou activités selon votre métier.
          </p>
          <div className="grid" style={{ marginTop: 20 }}>
            <article className="tile">
              <span className="num">ÉTAPE 01</span>
              <h3>Profil professionnel</h3>
              <p>Renseignez les informations de votre entreprise et vos coordonnées professionnelles.</p>
              <Link href="/profil-entreprise" style={{ display: "inline-block", color: "#1648c8", fontWeight: 700, marginTop: 18 }}>Configurer le profil →</Link>
            </article>
            <article className="tile">
              <span className="num">ÉTAPE 02</span>
              <h3>Créer un établissement</h3>
              <p>Ajoutez le nom, le type, l’adresse, les horaires et la présentation de votre établissement.</p>
              <Link href="/etablissements/nouveau" style={{ display: "inline-block", color: "#1648c8", fontWeight: 700, marginTop: 18 }}>Ajouter un établissement →</Link>
            </article>
            <article className="tile">
              <span className="num">ÉTAPE 03</span>
              <h3>Compléter votre offre</h3>
              <p>Ajoutez vos chambres, plats ou activités, avec photos, vidéos, tarifs et modalités.</p>
              <Link href="/fonctionnalites" style={{ display: "inline-block", color: "#1648c8", fontWeight: 700, marginTop: 18 }}>Voir les fonctionnalités →</Link>
            </article>
          </div>
        </section>
        <section className="panel">
          <h2>Activité récente</h2>
          <p style={{ color: "#667085", margin: 0 }}>Les nouvelles réservations, demandes et notifications apparaîtront ici après la connexion des services.</p>
        </section>
        <p style={{ color: "#98a2b3", fontSize: 12, marginTop: 22 }}>DOLOKALO PARTNERS · Tableau de bord professionnel</p>
      </main>
    </div>
  );
}
