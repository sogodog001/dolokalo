"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Media = { id: string; activity_id: string; media_type: "image" | "video"; storage_path: string; file_name: string; mime_type: string; file_size: number; sort_order: number };
const MAX_SIZE = 50 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/webm", "video/quicktime"];

export default function ActivityMediaManager({ activityId }: { activityId: string }) {
  const supabase = createClient();
  const [items, setItems] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    const { data, error: loadError } = await supabase.from("experience_activity_media")
      .select("id,activity_id,media_type,storage_path,file_name,mime_type,file_size,sort_order")
      .eq("activity_id", activityId).order("sort_order").order("created_at");
    if (loadError) setError(loadError.message);
    else setItems((data ?? []) as Media[]);
    setLoading(false);
  }
  useEffect(() => { void load(); }, [activityId]);

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setError(""); setNotice("");
    try {
      for (const file of Array.from(files)) {
        if (!ALLOWED.includes(file.type)) throw new Error(`Format non accepté : ${file.name}. Utilisez JPG, PNG, WebP, GIF, MP4, WebM ou MOV.`);
        if (file.size > MAX_SIZE) throw new Error(`${file.name} dépasse la limite de 50 Mo.`);
        const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
        const path = `${activityId}/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from("experience-media").upload(path, file, { contentType: file.type, upsert: false });
        if (uploadError) throw uploadError;
        const { data, error: insertError } = await supabase.from("experience_activity_media").insert({
          activity_id: activityId, media_type: file.type.startsWith("video/") ? "video" : "image",
          storage_path: path, file_name: file.name, mime_type: file.type, file_size: file.size,
          sort_order: items.length,
        }).select("id,activity_id,media_type,storage_path,file_name,mime_type,file_size,sort_order").single();
        if (insertError || !data) {
          await supabase.storage.from("experience-media").remove([path]);
          throw insertError ?? new Error("Le média n'a pas pu être enregistré.");
        }
        setItems((current) => [...current, data as Media]);
      }
      setNotice("Médias ajoutés à cette activité.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "L'ajout du média a échoué.");
    } finally { setBusy(false); }
  }

  async function remove(item: Media) {
    setBusy(true); setError(""); setNotice("");
    const { error: rowError } = await supabase.from("experience_activity_media").delete().eq("id", item.id);
    if (rowError) { setError(rowError.message); setBusy(false); return; }
    const { error: fileError } = await supabase.storage.from("experience-media").remove([item.storage_path]);
    setItems((current) => current.filter((entry) => entry.id !== item.id));
    if (fileError) setError("Le média a été retiré de la fiche, mais le fichier n'a pas pu être supprimé du stockage.");
    else setNotice("Média retiré.");
    setBusy(false);
  }

  function publicUrl(path: string) {
    return supabase.storage.from("experience-media").getPublicUrl(path).data.publicUrl;
  }

  return <section className="mt-5 w-full basis-full rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-[10px] font-extrabold tracking-[.18em] text-blue-700">GALERIE MULTIMÉDIA</p><h4 className="mt-1 font-bold text-slate-900">Photos et vidéos</h4><p className="mt-1 text-xs leading-5 text-slate-500">Ajoutez des images ou de courtes vidéos pour présenter l’expérience. 50 Mo maximum par fichier.</p></div>
      <label className={`inline-flex cursor-pointer items-center rounded-xl px-4 py-2.5 text-xs font-bold text-white ${busy ? "bg-slate-400" : "bg-[#174bdf] hover:bg-blue-800"}`}>
        {busy ? "Traitement…" : "+ Ajouter des médias"}
        <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" disabled={busy} className="sr-only" onChange={(event) => { void addFiles(event.target.files); event.currentTarget.value = ""; }}/>
      </label>
    </div>
    {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
    {notice && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{notice}</p>}
    {loading ? <p className="mt-4 text-xs text-slate-500">Chargement de la galerie…</p> : items.length === 0 ? <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-7 text-center text-xs text-slate-500">Aucun média pour le moment. Ajoutez des photos ou des vidéos.</div> : <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{items.map((item) => <div key={item.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="aspect-video bg-slate-100">{item.media_type === "video" ? <video src={publicUrl(item.storage_path)} controls preload="metadata" className="h-full w-full object-cover"/> : <img src={publicUrl(item.storage_path)} alt={item.file_name} className="h-full w-full object-cover"/>}</div>
      <div className="p-2.5"><p className="truncate text-[11px] font-semibold text-slate-700">{item.file_name}</p><div className="mt-2 flex items-center justify-between gap-2"><span className="text-[10px] uppercase tracking-wide text-slate-400">{item.media_type === "video" ? "Vidéo" : "Photo"}</span><button type="button" disabled={busy} onClick={() => void remove(item)} className="text-[11px] font-bold text-red-600 hover:text-red-800 disabled:opacity-50">Retirer</button></div></div>
    </div>)}</div>}
  </section>;
}
