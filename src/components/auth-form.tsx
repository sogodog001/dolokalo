"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Brand from "@/components/brand";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup" | "forgot" | "reset";

const copy = {
  login: { title: "Heureux de vous revoir", description: "Connectez-vous pour retrouver vos expériences et vos réservations.", action: "Se connecter" },
  signup: { title: "Créez votre compte", description: "Rejoignez DOLOKALO et préparez vos prochaines découvertes.", action: "Créer mon compte" },
  forgot: { title: "Réinitialiser le mot de passe", description: "Recevez un lien sécurisé pour choisir un nouveau mot de passe.", action: "Envoyer le lien" },
  reset: { title: "Choisissez un nouveau mot de passe", description: "Utilisez un mot de passe robuste que vous n’utilisez pas ailleurs.", action: "Enregistrer le mot de passe" },
};

export default function AuthForm({ mode }: { mode: Mode }) {
  const supabase = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const destination = nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/espace";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const current = copy[mode];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: { display_name: name.trim() },
          },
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
        router.push("/espace");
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
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_85%_12%,rgba(15,75,255,.09),transparent_30%),linear-gradient(180deg,#fff_0%,#f8faff_100%)] px-5 py-8">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link href="/" aria-label="DOLOKALO, accueil"><Brand /></Link>
        <Link className="text-sm font-semibold text-slate-600 hover:text-blue-700" href="/">Retour à l’accueil</Link>
      </div>
      <section className="mx-auto mt-12 grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_80px_rgba(16,35,75,.09)] md:grid-cols-[.9fr_1.1fr]">
        <div className="hidden flex-col justify-between bg-[#102b69] p-10 text-white md:flex">
          <div><span className="text-[10px] font-bold tracking-[.22em] text-blue-200">DOLOKALO / YOUR WORLD</span><h1 className="mt-8 text-4xl font-bold leading-tight tracking-[-.04em]">Le monde s’ouvre.<br />À vous de vivre.</h1><p className="mt-5 max-w-xs text-sm leading-7 text-blue-100/80">Découvrez des destinations, préparez vos séjours et gardez vos expériences au même endroit.</p></div>
          <span className="text-xs tracking-widest text-blue-200/70">EXPLORE · STAY · EXPERIENCE</span>
        </div>
        <div className="p-7 sm:p-10 md:p-12">
          <span className="text-[10px] font-extrabold tracking-[.2em] text-blue-700">VOTRE ESPACE DOLOKALO</span>
          <h2 className="mt-4 text-3xl font-bold tracking-[-.04em] text-slate-900">{current.title}</h2>
          <p className="mt-3 text-sm leading-6 text-slate-500">{current.description}</p>
          <form className="mt-8 space-y-5" onSubmit={submit}>
            {mode === "signup" && <label className="block text-xs font-bold text-slate-700">Nom complet<input required autoComplete="name" value={name} onChange={(event)=>setName(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 text-sm font-normal outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" placeholder="Votre nom" /></label>}
            {mode !== "reset" && <label className="block text-xs font-bold text-slate-700">Adresse e-mail<input required type="email" autoComplete="email" value={email} onChange={(event)=>setEmail(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 text-sm font-normal outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" placeholder="nom@exemple.com" /></label>}
            {(mode === "login" || mode === "signup" || mode === "reset") && <label className="block text-xs font-bold text-slate-700">{mode === "reset" ? "Nouveau mot de passe" : "Mot de passe"}<input required type="password" minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(event)=>setPassword(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 text-sm font-normal outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" placeholder="8 caractères minimum" /></label>}
            {mode === "login" && <div className="text-right"><Link href="/mot-de-passe-oublie" className="text-xs font-semibold text-blue-700 hover:underline">Mot de passe oublié ?</Link></div>}
            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700">{error}</p>}
            {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs leading-5 text-emerald-800">{message}</p>}
            <button disabled={busy} type="submit" className="flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-[#174bdf] px-5 text-sm font-bold text-white shadow-lg shadow-blue-700/15 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">{busy ? "Veuillez patienter…" : current.action}<span aria-hidden="true">↗</span></button>
          </form>
          <div className="mt-7 text-center text-xs text-slate-500">{mode === "login" ? <>Pas encore de compte ? <Link className="font-bold text-blue-700" href="/inscription">Créer un compte</Link></> : mode === "signup" ? <>Déjà inscrit ? <Link className="font-bold text-blue-700" href="/connexion">Se connecter</Link></> : <Link className="font-bold text-blue-700" href="/connexion">Retour à la connexion</Link>}</div>
        </div>
      </section>
    </main>
  );
}
