"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Property = { id: string; title: string; property_type: string; description: string | null; address_line: string | null; postal_code: string | null; check_in_time: string | null; check_out_time: string | null; status: string };
type Destination = { id: string; name: string; country_code: string | null } | null;
type Room = { id: string; name: string; description: string | null; max_guests: number; bed_configuration: string | null; base_price: number; currency: string; total_units: number; is_active: boolean };
type Photo = { id: string; image_url: string; alt_text: string | null; display_order: number; is_cover: boolean };

export default function PropertyEditor({ property, destination, initialRooms, initialPhotos }: { property: Property; destination: Destination; initialRooms: Room[]; initialPhotos: Photo[] }) {
  const supabase = createClient();
  const router = useRouter();
  const priceCurrency = ({ ML: "XOF", SN: "XOF", MA: "MAD", TR: "TRY", FR: "EUR", KE: "KES", ZA: "ZAR" } as Record<string, string>)[destination?.country_code ?? ""] ?? "XOF";
  const [description, setDescription] = useState(property.description ?? "");
  const [address, setAddress] = useState(property.address_line ?? "");
  const [postalCode, setPostalCode] = useState(property.postal_code ?? "");
  const [checkIn, setCheckIn] = useState(property.check_in_time?.slice(0,5) ?? "14:00");
  const [checkOut, setCheckOut] = useState(property.check_out_time?.slice(0,5) ?? "11:00");
  const [rooms, setRooms] = useState(initialRooms);
  const [status, setStatus] = useState(property.status);
  const [photos, setPhotos] = useState(initialPhotos);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ done: 0, total: 0 });
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [roomName, setRoomName] = useState("");
  const [capacity, setCapacity] = useState("2");
  const [price, setPrice] = useState("");
  const [units, setUnits] = useState("1");
  const [bed, setBed] = useState("Lit double");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");


  useEffect(() => {
    let active = true;
    async function loadPhotoUrls() {
      const entries = await Promise.all(initialPhotos.map(async (photo) => {
        const { data } = await supabase.storage.from("property-photos").createSignedUrl(photo.image_url, 3600);
        return [photo.id, data?.signedUrl ?? ""] as const;
      }));
      if (active) setPhotoUrls(Object.fromEntries(entries));
    }
    void loadPhotoUrls();
    return () => { active = false; };
  }, [initialPhotos]);

  async function uploadPhotos(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    if (!files.length) return;
    if (photos.length + files.length > 20) {
      setError("La galerie est limitée à 20 photos.");
      input.value = "";
      return;
    }

    setUploading(true);
    setUploadProgress({ done: 0, total: files.length });
    setError("");
    setMessage("");

    let nextOrder = photos.length;
    let shouldCover = photos.length === 0;
    const uploadedPhotos: Photo[] = [];
    const uploadedUrls: Record<string, string> = {};
    const failures: string[] = [];

    try {
      for (const [index, file] of files.entries()) {
        try {
          const extensionFromName = file.name.split(".").pop()?.toLowerCase() ?? "";
          const mime = file.type.toLowerCase();
          const format = mime === "image/jpeg" || mime === "image/jpg" || extensionFromName === "jpg" || extensionFromName === "jpeg"
            ? { contentType: "image/jpeg", extension: "jpg" }
            : mime === "image/png" || extensionFromName === "png"
              ? { contentType: "image/png", extension: "png" }
              : mime === "image/webp" || extensionFromName === "webp"
                ? { contentType: "image/webp", extension: "webp" }
                : null;

          if (!format) throw new Error("Format non accepté (utilisez JPG, PNG ou WebP).");
          if (!file.size) throw new Error("Le fichier est vide ou inaccessible.");
          if (file.size > 8 * 1024 * 1024) throw new Error("Le fichier dépasse la limite de 8 Mo.");

          const path = property.id + "/" + crypto.randomUUID() + "." + format.extension;
          const { error: uploadError } = await supabase.storage
            .from("property-photos")
            .upload(path, file, { contentType: format.contentType, upsert: false });
          if (uploadError) throw uploadError;

          const { data, error: rowError } = await supabase
            .from("property_photos")
            .insert({
              property_id: property.id,
              image_url: path,
              alt_text: file.name.slice(0, 200),
              display_order: nextOrder,
              is_cover: shouldCover,
            })
            .select("id,image_url,alt_text,display_order,is_cover")
            .single();

          if (rowError || !data) {
            await supabase.storage.from("property-photos").remove([path]);
            throw rowError ?? new Error("La photo n’a pas pu être ajoutée à la galerie.");
          }

          uploadedPhotos.push(data);
          const { data: signed, error: signedError } = await supabase.storage
            .from("property-photos")
            .createSignedUrl(path, 3600);
          if (!signedError && signed?.signedUrl) uploadedUrls[data.id] = signed.signedUrl;

          nextOrder += 1;
          shouldCover = false;
        } catch (cause) {
          failures.push(file.name + " : " + (cause instanceof Error ? cause.message : "échec de l’envoi"));
        } finally {
          setUploadProgress({ done: index + 1, total: files.length });
        }
      }

      if (uploadedPhotos.length) {
        setPhotos((current) => [...current, ...uploadedPhotos]);
        setPhotoUrls((current) => ({ ...current, ...uploadedUrls }));
      }

      if (failures.length) {
        setError(
          (uploadedPhotos.length
            ? uploadedPhotos.length + " photo(s) ajoutée(s), mais certaines n’ont pas été envoyées. "
            : "Aucune photo n’a été enregistrée. ") +
          failures.join(" ")
        );
      } else {
        setMessage(uploadedPhotos.length + " photo(s) ajoutée(s) et enregistrée(s) dans votre galerie.");
      }
      // L’état local est déjà mis à jour : ne pas rafraîchir la route après l’envoi des photos.
    } finally {
      input.value = "";
      setUploading(false);
    }
  }

  async function setCover(photo: Photo) {
    setError(""); setMessage("");
    const { error: clearError } = await supabase.from("property_photos").update({ is_cover: false }).eq("property_id", property.id);
    if (clearError) { setError(clearError.message); return; }
    const { error: coverError } = await supabase.from("property_photos").update({ is_cover: true }).eq("id", photo.id);
    if (coverError) { setError(coverError.message); return; }
    setPhotos((current) => current.map((item) => ({ ...item, is_cover: item.id === photo.id })));
    setMessage("La photo principale a été mise à jour.");
  }

  async function deletePhoto(photo: Photo) {
    setError(""); setMessage("");
    const { error: deleteError } = await supabase.from("property_photos").delete().eq("id", photo.id);
    if (deleteError) { setError(deleteError.message); return; }
    await supabase.storage.from("property-photos").remove([photo.image_url]);
    const remaining = photos.filter((item) => item.id !== photo.id);
    setPhotos(remaining);
    if (photo.is_cover && remaining[0]) await setCover(remaining[0]);
    setPhotoUrls((current) => { const next = { ...current }; delete next[photo.id]; return next; });
    setMessage("La photo a été retirée de la galerie.");
  }

  async function saveDetails(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const { error: updateError } = await supabase.from("accommodation_properties").update({
      description: description.trim() || null, address_line: address.trim() || null,
      postal_code: postalCode.trim() || null, check_in_time: checkIn, check_out_time: checkOut,
    }).eq("id", property.id);
    setBusy(false);
    if (updateError) { setError(updateError.message); return; }
    setMessage("Les informations de l’établissement ont été enregistrées."); router.refresh();
  }

  async function togglePublication() {
    setBusy(true); setError(""); setMessage("");
    try {
      const nextStatus = status === "published" ? "paused" : "published";
      if (nextStatus === "published") {
        if (description.trim().length < 40) throw new Error("Ajoutez une description d’au moins 40 caractères.");
        if (!address.trim()) throw new Error("Renseignez l’adresse de l’établissement.");
        if (!rooms.some((room) => room.is_active)) throw new Error("Ajoutez au moins une catégorie de chambre active.");
        if (photos.length === 0) throw new Error("Ajoutez au moins une photo authentique de l’établissement.");

        const activeRoomIds = rooms.filter((room) => room.is_active).map((room) => room.id);
        const today = new Date().toISOString().slice(0, 10);
        const horizon = new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10);
        const { data: availability, error: availabilityError } = await supabase
          .from("room_availability")
          .select("room_type_id")
          .in("room_type_id", activeRoomIds)
          .gte("stay_date", today)
          .lte("stay_date", horizon)
          .eq("is_closed", false)
          .gt("available_units", 0);
        if (availabilityError) throw availabilityError;
        const configuredRooms = new Set((availability ?? []).map((day: { room_type_id: string }) => day.room_type_id));
        if (activeRoomIds.some((id) => !configuredRooms.has(id))) {
          throw new Error("Configurez au moins une date ouverte avec des chambres disponibles pour chaque catégorie dans le calendrier.");
        }
      }

      const { error: updateError } = await supabase
        .from("accommodation_properties")
        .update({ description: description.trim() || null, address_line: address.trim() || null, postal_code: postalCode.trim() || null, check_in_time: checkIn, check_out_time: checkOut, status: nextStatus, updated_at: new Date().toISOString() })
        .eq("id", property.id);
      if (updateError) throw updateError;
      setStatus(nextStatus);
      setMessage(nextStatus === "published"
        ? "Votre établissement est maintenant publié et visible dans le catalogue."
        : "Votre établissement est en pause et n’apparaît plus dans le catalogue.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de modifier le statut de l’établissement.");
    } finally {
      setBusy(false);
    }
  }

  async function addRoom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const { data, error: insertError } = await supabase.from("room_types").insert({
      property_id: property.id, name: roomName.trim(), max_guests: Number(capacity),
      base_price: Number(price), currency: priceCurrency,
      total_units: Number(units), bed_configuration: bed, is_active: true,
    }).select("id,name,description,max_guests,bed_configuration,base_price,currency,total_units,is_active").single();
    setBusy(false);
    if (insertError || !data) { setError(insertError?.message ?? "Impossible d’ajouter cette catégorie de chambre."); return; }
    setRooms((current) => [...current, data]); setRoomName(""); setPrice(""); setUnits("1");
    setMessage("La catégorie de chambre a été ajoutée."); router.refresh();
  }

  return <div className="space-y-5">
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <p className="text-[10px] font-extrabold tracking-[.18em] text-blue-700">STATUT DE L’ÉTABLISSEMENT</p>
        <p className="mt-2 text-sm font-bold text-slate-900">{status === "published" ? "Publié et visible par les voyageurs" : status === "paused" ? "En pause" : "Brouillon — non visible publiquement"}</p>
        <p className="mt-1 text-xs text-slate-500">La publication exige une présentation complète, une chambre, une photo et une disponibilité ouverte.</p>
      </div>
      <button type="button" onClick={() => void togglePublication()} disabled={busy || status === "archived"} className="rounded-xl bg-[#174bdf] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-700/15 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
        {busy ? "Mise à jour…" : status === "published" ? "Mettre en pause" : "Publier l’établissement"}
      </button>
    </section>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4"><div><p className="text-sm font-bold text-slate-900">Gérer les disponibilités</p><p className="mt-1 text-xs text-slate-600">Configurez les dates ouvertes, les fermetures et les tarifs journaliers.</p></div><a href={`/espace-hebergeur/${property.id}/disponibilites`} className="rounded-xl bg-[#174bdf] px-4 py-3 text-sm font-bold text-white">Ouvrir le calendrier →</a></div><div className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-6"><p className="text-[10px] font-extrabold tracking-[.18em] text-blue-700">ÉTAPE 2 / PRÉSENTATION</p><h2 className="mt-2 text-xl font-bold text-slate-950">Informations de l’établissement</h2><p className="mt-1 text-sm text-slate-500">{destination?.name ?? "Destination non renseignée"} · Enregistré comme brouillon</p></div>
      <form onSubmit={saveDetails} className="space-y-4">
        <label className="block text-xs font-bold text-slate-700">Description<textarea rows={6} maxLength={3000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Présentez votre établissement, son ambiance et ses services…" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" /></label>
        <label className="block text-xs font-bold text-slate-700">Adresse<input value={address} onChange={(e) => setAddress(e.target.value)} maxLength={250} placeholder="Rue, quartier, repère…" className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 text-sm font-normal outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" /></label>
        <label className="block text-xs font-bold text-slate-700">Code postal (facultatif)<input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} maxLength={30} className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 text-sm font-normal outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-bold text-slate-700">Arrivée à partir de<input type="time" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3 text-sm" /></label>
          <label className="text-xs font-bold text-slate-700">Départ avant<input type="time" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3 text-sm" /></label>
        </div>
        <button disabled={busy} className="rounded-xl bg-[#174bdf] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Enregistrement…" : "Enregistrer les informations"}</button>
      </form>
    </section>

    <section className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <p className="text-[10px] font-extrabold tracking-[.18em] text-blue-700">ÉTAPE 3 / OFFRE</p><h2 className="mt-2 text-xl font-bold text-slate-950">Chambres et tarifs</h2><p className="mt-1 text-sm text-slate-500">Ajoutez les catégories réellement disponibles dans votre établissement.</p>
        <div className="mt-5 space-y-3">{rooms.length ? rooms.map((room) => <div key={room.id} className="rounded-xl border border-slate-200 p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-bold text-slate-900">{room.name}</p><p className="mt-1 text-xs text-slate-500">{room.bed_configuration ?? "Configuration non précisée"} · {room.max_guests} voyageur(s) · {room.total_units} unité(s)</p></div><p className="whitespace-nowrap text-sm font-bold text-slate-900">{Number(room.base_price).toLocaleString("fr-FR")} {room.currency}</p></div></div>) : <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Aucune chambre ajoutée pour le moment.</p>}</div>
        <form onSubmit={addRoom} className="mt-6 space-y-3 border-t border-slate-100 pt-5">
          <h3 className="font-bold text-slate-900">Ajouter une catégorie</h3>
          <label className="block text-xs font-bold text-slate-700">Nom<input required maxLength={100} value={roomName} onChange={(e) => setRoomName(e.target.value)} placeholder="Ex. Chambre standard" className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal" /></label>
          <label className="block text-xs font-bold text-slate-700">Type de couchage<input value={bed} onChange={(e) => setBed(e.target.value)} maxLength={120} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-bold text-slate-700">Voyageurs max.<input required type="number" min="1" max="20" value={capacity} onChange={(e) => setCapacity(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal" /></label>
            <label className="text-xs font-bold text-slate-700">Nombre de chambres<input required type="number" min="1" max="500" value={units} onChange={(e) => setUnits(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal" /></label>
          </div>
          <label className="block text-xs font-bold text-slate-700">Prix par nuit ({priceCurrency})<input required type="number" min="1" step="1" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Ex. 25000" className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal" /></label>
          <button disabled={busy} className="w-full rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-800 disabled:opacity-50">{busy ? "Enregistrement…" : "+ Ajouter cette catégorie"}</button>
        </form>
      </div>
    </section>
    {(message || error) && <div className="lg:col-span-2">{error ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p> : <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{message}</p>}</div>}
    <section className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-[10px] font-extrabold tracking-[.18em] text-blue-700">ÉTAPE 4 / VISUELS</p><h2 className="mt-2 text-xl font-bold text-slate-950">Galerie photos</h2><p className="mt-1 text-sm text-slate-500">Ajoutez des images authentiques. JPG, PNG ou WebP · 8 Mo maximum par image.</p></div><div className="flex items-center gap-3"><input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" multiple disabled={uploading} onChange={uploadPhotos} className="hidden" /><button type="button" onClick={() => photoInputRef.current?.click()} disabled={uploading} className="rounded-xl bg-[#174bdf] px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60">{uploading ? "Envoi en cours…" : "+ Ajouter des photos"}</button></div></div>{uploading && <div className="mt-4 rounded-xl bg-blue-50 p-3 text-sm font-semibold text-blue-800" role="status">Envoi des photos : {uploadProgress.done} / {uploadProgress.total}<div className="mt-2 h-2 overflow-hidden rounded-full bg-blue-100"><div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: (uploadProgress.total ? uploadProgress.done / uploadProgress.total * 100 : 0) + "%" }} /></div></div>}
      {photos.length ? <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{photos.map((photo) => <div key={photo.id} className="overflow-hidden rounded-xl border border-slate-200"><div className="aspect-[4/3] bg-slate-100">{photoUrls[photo.id] ? <img src={photoUrls[photo.id]} alt={photo.alt_text ?? property.title} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-xs text-slate-400">Chargement…</div>}</div><div className="space-y-2 p-3">{photo.is_cover && <span className="inline-block rounded-full bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700">Photo principale</span>}<button type="button" onClick={() => void setCover(photo)} disabled={photo.is_cover} className="block text-left text-xs font-semibold text-blue-700 disabled:text-slate-400">{photo.is_cover ? "Déjà sélectionnée" : "Définir comme principale"}</button><button type="button" onClick={() => void deletePhoto(photo)} className="text-xs font-semibold text-red-600">Retirer la photo</button></div></div>)}</div> : <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center"><p className="font-semibold text-slate-700">Votre galerie est vide</p><p className="mt-1 text-xs text-slate-500">Ajoutez quelques photos pour présenter votre établissement.</p></div>}
    </section>
  </div></div>;
}
