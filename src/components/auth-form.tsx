"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup" | "forgot" | "reset";
type Audience = "traveler" | "host";

const copy = {
  login: { eyebrow: "BON RETOUR", title: "Heureux de vous revoir.", description: "Retrouvez vos destinations, vos séjours et toutes vos réservations au même endroit.", action: "Se connecter" },
  signup: { eyebrow: "BIENVENUE DANS VOTRE MONDE", title: "Le voyage commence ici.", description: "Créez votre compte et préparez vos prochaines découvertes avec DOLOKALO.", action: "Créer mon compte" },
  forgot: { eyebrow: "ACCÈS AU COMPTE", title: "Réinitialisez votre accès.", description: "Saisissez votre adresse e-mail. Nous vous enverrons un lien sécurisé si elle correspond à un compte.", action: "Envoyer le lien" },
  reset: { eyebrow: "SÉCURITÉ DU COMPTE", title: "Choisissez un nouveau mot de passe.", description: "Créez un mot de passe robuste pour protéger votre espace DOLOKALO.", action: "Enregistrer le mot de passe" },
};

const fieldClass = "mt-2 h-[54px] w-full rounded-2xl border border-slate-200 bg-white px-4 text-[15px] font-medium text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10";

export default function AuthForm({ mode, audience = "traveler" }: { mode: Mode; audience?: Audience }) {
  const supabase = createClient();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const current = audience === "host" && mode === "login"
    ? { eyebrow: "ESPACE PROFESSIONNEL", title: "Bienvenue dans votre espace partenaire.", description: "Connectez-vous pour retrouver vos établissements, reprendre vos brouillons et gérer vos publications et réservations.", action: "Accéder à mon tableau de bord" }
    : copy[mode];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextPath = new URLSearchParams(window.location.search).get("next");
    const destination = nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : audience === "host" ? "/espace-hebergeur" : "/espace";
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback`, data: { display_name: name.trim() } },
        });
        if (authError) throw authError;
        if (data.session) {
          router.push(destination);
          router.refresh();
        } else {
          setMessage("Votre demande a été enregistrée. Consultez votre boîte mail pour confirmer votre adresse.");
        }
      } else if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        router.push(destination);
        router.refresh();
      } else if (mode === "forgot") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?next=/nouveau-mot-de-passe`,
        });
        if (authError) throw authError;
        setMessage("Si cette adresse correspond à un compte, un lien de réinitialisation sera envoyé.");
      } else {
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        setMessage("Votre mot de passe a été mis à jour. Vous pouvez maintenant vous connecter.");
        router.push("/connexion");
        router.refresh();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Une erreur est survenue. Veuillez réessayer.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto grid w-full max-w-6xl overflow-hidden rounded-[30px] border border-slate-200/80 bg-white shadow-[0_30px_100px_rgba(15,35,85,.12)] lg:min-h-[650px] lg:grid-cols-[.92fr_1.08fr]">
      <aside className="relative hidden overflow-hidden bg-[#071b50] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="pointer-events-none absolute -right-28 -top-24 h-80 w-80 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-12 -top-8 h-48 w-48 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-36 -left-24 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="relative">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[.07] px-3 py-2 text-[10px] font-bold tracking-[.2em] text-blue-100">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-300" /> {audience === "host" ? "DOLOKALO · PARTNER SPACE" : "DOLOKALO · YOUR WORLD"}
          </div>
          <h1 className="mt-12 max-w-md text-[clamp(2.5rem,4vw,4rem)] font-semibold leading-[1.04] tracking-[-.065em]">
            Le monde s’ouvre.<br /><span className="text-blue-300">À vous de vivre.</span>
          </h1>
          <p className="mt-7 max-w-sm text-[15px] leading-7 text-blue-100/75">
            {audience === "host" ? "Pilotez vos établissements, préparez vos fiches et développez votre activité avec DOLOKALO." : "Explorez de nouvelles destinations, trouvez votre prochain séjour et donnez une nouvelle dimension à vos voyages."}
          </p>
        </div>
        <div className="relative flex items-center justify-between border-t border-white/15 pt-6 text-[10px] font-bold tracking-[.2em] text-blue-200/70">
          <span>EXPLORE · STAY · EXPERIENCE</span><span>01 / 03</span>
        </div>
      </aside>

      <div className="flex items-center justify-center px-6 py-10 sm:px-10 sm:py-14 lg:px-14 xl:px-20">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2 text-[10px] font-extrabold tracking-[.2em] text-blue-700 lg:hidden">
            <span className="h-2 w-2 rounded-full bg-blue-600" /> {audience === "host" ? "ESPACE PROFESSIONNEL" : "VOTRE ESPACE DOLOKALO"}
          </div>
          <div className="mb-8 hidden h-1 w-12 rounded-full bg-blue-600 lg:block" />
          <p className="text-[10px] font-extrabold tracking-[.22em] text-blue-700">{current.eyebrow}</p>
          <h2 className="mt-4 text-[clamp(2rem,4vw,2.8rem)] font-semibold leading-[1.08] tracking-[-.055em] text-[#0b1738]">{current.title}</h2>
          <p className="mt-4 text-[14px] leading-7 text-slate-500">{current.description}</p>

          <form className="mt-9 space-y-5" onSubmit={submit}>
            {mode === "signup" && (
              <label className="block text-[13px] font-bold text-slate-700">Nom complet
                <input required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} placeholder="Votre nom complet" />
              </label>
            )}
            {mode !== "reset" && (
              <label className="block text-[13px] font-bold text-slate-700">Adresse e-mail
                <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={fieldClass} placeholder="nom@exemple.com" />
              </label>
            )}
            {(mode === "login" || mode === "signup" || mode === "reset") && (
              <label className="block text-[13px] font-bold text-slate-700">{mode === "reset" ? "Nouveau mot de passe" : "Mot de passe"}
                <div className="relative">
                  <input required type={showPassword ? "text" : "password"} minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(event) => setPassword(event.target.value)} className={fieldClass + " pr-20"} placeholder="8 caractères minimum" />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute inset-y-0 right-4 my-auto h-8 text-xs font-bold text-blue-700 hover:text-blue-900">{showPassword ? "Masquer" : "Afficher"}</button>
                </div>
              </label>
            )}
            {mode === "login" && <div className="text-right"><Link href={audience === "host" ? "/mot-de-passe-oublie?next=/espace-hebergeur" : "/mot-de-passe-oublie"} className="text-[13px] font-semibold text-blue-700 hover:text-blue-900">Mot de passe oublié ?</Link></div>}
            {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-[13px] leading-6 text-red-700">{error}</p>}
            {message && <p role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-[13px] leading-6 text-emerald-800">{message}</p>}
            <button disabled={busy} type="submit" className="group flex h-[56px] w-full items-center justify-center gap-3 rounded-2xl bg-[#174bdf] px-5 text-[14px] font-bold text-white shadow-[0_12px_28px_rgba(23,75,223,.22)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#103fc6] hover:shadow-[0_16px_32px_rgba(23,75,223,.28)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0">
              {busy ? "Veuillez patienter…" : current.action}<span aria-hidden="true" className="transition-transform group-hover:translate-x-1">↗</span>
            </button>
          </form>

          <div className="mt-8 border-t border-slate-100 pt-6 text-center text-[13px] text-slate-500">
            {audience === "host" ? <Link className="font-bold text-blue-700 hover:text-blue-900" href="/connexion">Accès voyageur</Link> : mode === "login" ? <>Pas encore de compte ? <Link className="font-bold text-blue-700 hover:text-blue-900" href="/inscription">Créer un compte</Link></> : mode === "signup" ? <>Déjà inscrit ? <Link className="font-bold text-blue-700 hover:text-blue-900" href="/connexion">Se connecter</Link></> : <Link className="font-bold text-blue-700 hover:text-blue-900" href="/connexion">Retour à la connexion</Link>}
          </div>
          <p className="mt-6 text-center text-[10px] font-semibold tracking-[.12em] text-slate-400">{audience === "host" ? "VOTRE ACTIVITÉ, VOTRE ESPACE PROFESSIONNEL" : "VOS VOYAGES COMMENCENT AVEC DOLOKALO"}</p>
        </div>
      </div>
    </section>
  );
}
