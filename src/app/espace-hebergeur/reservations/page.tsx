import Link from "next/link";
import { redirect } from "next/navigation";
import Brand from "@/components/brand";
import { createClient } from "@/lib/supabase/server";
import HostBookings from "./host-bookings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Réservations | DOLOKALO" };

export default async function HostBookingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion?next=/espace-hebergeur/reservations");

  const { data: properties, error: propertyError } = await supabase
    .from("accommodation_properties").select("id,title").order("title");
  const propertyList = properties ?? [];
  const propertyIds = propertyList.map((item) => item.id);

  let bookings: Array<{id:string;property_id:string;room_type_id:string;guest_user_id:string;check_in:string;check_out:string;guests:number;currency:string;total_amount:number;status:string;guest_note:string|null;created_at:string}> = [];
  let profiles: Array<{id:string;display_name:string|null;phone:string|null}> = [];
  let rooms: Array<{id:string;name:string}> = [];
  let bookingError = propertyError?.message ?? "";

  if (propertyIds.length) {
    const result = await supabase.from("bookings")
      .select("id,property_id,room_type_id,guest_user_id,check_in,check_out,guests,currency,total_amount,status,guest_note,created_at")
      .in("property_id", propertyIds).order("created_at", { ascending: false });
    if (result.error) bookingError = result.error.message;
    bookings = result.data ?? [];
    const guestIds = [...new Set(bookings.map((item) => item.guest_user_id))];
    const roomIds = [...new Set(bookings.map((item) => item.room_type_id))];
    const [profileResult, roomResult] = await Promise.all([
      guestIds.length ? supabase.from("profiles").select("id,display_name,phone").in("id", guestIds) : Promise.resolve({data:[],error:null}),
      roomIds.length ? supabase.from("room_types").select("id,name").in("id", roomIds) : Promise.resolve({data:[],error:null}),
    ]);
    profiles = profileResult.data ?? [];
    rooms = roomResult.data ?? [];
  }

  const prepared = bookings.map((booking) => ({
    ...booking,
    property_title: propertyList.find((item) => item.id === booking.property_id)?.title ?? "Établissement",
    room_name: rooms.find((item) => item.id === booking.room_type_id)?.name ?? "Hébergement",
    guest_name: profiles.find((item) => item.id === booking.guest_user_id)?.display_name ?? "Voyageur",
    guest_phone: profiles.find((item) => item.id === booking.guest_user_id)?.phone ?? null,
  }));

  return <main className="min-h-screen bg-[#f6f8fc] text-slate-900">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8"><Link href="/"><Brand /></Link><Link href="/espace-hebergeur" className="text-sm font-semibold text-blue-700 hover:text-blue-900">← Tableau de bord</Link></div></header>
    <div className="mx-auto max-w-7xl px-5 py-9 sm:px-8 sm:py-12">
      <p className="text-[10px] font-extrabold tracking-[.2em] text-blue-700">DOLOKALO / GESTION</p>
      <h1 className="mt-3 text-3xl font-bold tracking-[-.04em] text-[#102044] sm:text-4xl">Vos réservations.</h1>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">Suivez les demandes de séjour, consultez les détails et mettez à jour leur statut depuis un seul espace.</p>
      <div className="mt-8"><HostBookings initialBookings={prepared} initialError={bookingError} /></div>
    </div>
  </main>;
}
