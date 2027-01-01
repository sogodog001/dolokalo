import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const MAX_PHOTOS = 20;

function acceptedImage(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const mime = file.type.toLowerCase();
  if (mime === "image/jpeg" || mime === "image/jpg" || extension === "jpg" || extension === "jpeg") {
    return { contentType: "image/jpeg", extension: "jpg" };
  }
  if (mime === "image/png" || extension === "png") return { contentType: "image/png", extension: "png" };
  if (mime === "image/webp" || extension === "webp") return { contentType: "image/webp", extension: "webp" };
  return null;
}

export async function POST(request: Request, context: { params: Promise<{ propertyId: string }> }) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Votre session a expiré. Reconnectez-vous puis réessayez." }, { status: 401 });

  const { propertyId } = await context.params;
  const { data: property, error: propertyError } = await supabase
    .from("accommodation_properties")
    .select("id,organization_id")
    .eq("id", propertyId)
    .maybeSingle();
  if (propertyError || !property) return NextResponse.json({ error: "Cet établissement est introuvable." }, { status: 404 });

  const { data: organization, error: organizationError } = await supabase
    .from("organizations")
    .select("id,owner_id")
    .eq("id", property.organization_id)
    .maybeSingle();
  if (organizationError || !organization || organization.owner_id !== user.id) {
    return NextResponse.json({ error: "Vous n’êtes pas autorisé à modifier cet établissement." }, { status: 403 });
  }

  const formData = await request.formData();
  const files = formData.getAll("photos").filter((item): item is File => item instanceof File);
  if (!files.length) return NextResponse.json({ error: "Sélectionnez au moins une photo." }, { status: 400 });

  const { count, error: countError } = await supabase
    .from("property_photos")
    .select("id", { count: "exact", head: true })
    .eq("property_id", propertyId);
  if (countError) return NextResponse.json({ error: "Impossible de vérifier la galerie. Réessayez." }, { status: 500 });
  if ((count ?? 0) + files.length > MAX_PHOTOS) {
    return NextResponse.json({ error: "La galerie est limitée à 20 photos." }, { status: 400 });
  }

  const saved: Array<{ id: string; image_url: string; alt_text: string | null; display_order: number; is_cover: boolean; signed_url: string }> = [];
  let nextOrder = count ?? 0;
  let needsCover = nextOrder === 0;

  for (const file of files) {
    const format = acceptedImage(file);
    if (!format) return NextResponse.json({ error: `Format non accepté pour « ${file.name} ». Utilisez JPG, PNG ou WebP.` }, { status: 400 });
    if (!file.size || file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: `Le fichier « ${file.name} » est vide ou dépasse 8 Mo.` }, { status: 400 });
    }

    const path = `${propertyId}/${crypto.randomUUID()}.${format.extension}`;
    const { error: uploadError } = await supabase.storage.from("property-photos").upload(path, file, {
      contentType: format.contentType,
      upsert: false,
    });
    if (uploadError) return NextResponse.json({ error: `Échec de l’envoi de « ${file.name} » : ${uploadError.message}` }, { status: 500 });

    const { data: photo, error: insertError } = await supabase
      .from("property_photos")
      .insert({
        property_id: propertyId,
        image_url: path,
        alt_text: file.name.slice(0, 200),
        display_order: nextOrder,
        is_cover: needsCover,
      })
      .select("id,image_url,alt_text,display_order,is_cover")
      .single();

    if (insertError || !photo) {
      await supabase.storage.from("property-photos").remove([path]);
      return NextResponse.json({ error: insertError?.message ?? "La photo n’a pas pu être enregistrée." }, { status: 500 });
    }

    const { data: signed, error: signedError } = await supabase.storage.from("property-photos").createSignedUrl(path, 3600);
    if (signedError || !signed?.signedUrl) {
      return NextResponse.json({ error: "La photo est enregistrée, mais son aperçu n’a pas pu être généré. Rechargez la fiche pour l’afficher." }, { status: 500 });
    }

    saved.push({ ...photo, signed_url: signed.signedUrl });
    nextOrder += 1;
    needsCover = false;
  }

  return NextResponse.json({ photos: saved }, { status: 201 });
}
