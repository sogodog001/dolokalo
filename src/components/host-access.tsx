"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function HostAccess() {
  const router = useRouter();
  const params = useSearchParams();
  const started = useRef(false);
  const [message, setMessage] = useState("Ouverture de votre espace professionnel…");
  const [error, setError] = useState("");

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let active = true;
    const supabase = createClient();
    const next = params.get("next");
    const destination = next && next.startsWith("/espace-hebergeur") && !next.includes("..") ? next : "/espace-hebergeur";

    async function enter() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        if (active) router.replace(destination);
        return;
      }
      const { error: signInError } = await supabase.auth.signInAnonymously();
      if (signInError) throw signInError;
      if (active) router.replace(destination);
    }

    enter().catch((cause: unknown) => {
      if (!active) return;
      setMessage("");
      setError(cause instanceof Error ? cause.message : "L’accès automatique est indisponible pour le moment.");
    });
    return () => { active = false; };
  }, [params, router]);

  return <section className="mx-auto flex min-h-[60vh] w-full max-w-xl flex-col items-center justify-center px-6 text-center">
    <div className="mb-6 grid h-16 w-16 place-items-center rounded-2xl bg-blue-600 text-2xl font-black text-white shadow-lg shadow-blue-600/20">D</div>
    <p className="text-xs font-extrabold tracking-[.2em] text-blue-700">DOLOKALO · ESPACE PROFESSIONNEL</p>
    <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-950">Votre tableau de bord</h1>
    {message && <p role="status" className="mt-4 text-sm text-slate-500">{message}</p>}
    {error && <div role="alert" className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-left text-sm leading-6 text-amber-900"><p className="font-bold">L’accès automatique doit être activé dans Supabase.</p><p className="mt-2">Aucun compte e-mail ni mot de passe ne sera demandé. Le mode d’accès invité n’est pas encore autorisé par la configuration actuelle du projet.</p><p className="mt-2 text-xs text-amber-800">{error}</p></div>}
  </section>;
}
