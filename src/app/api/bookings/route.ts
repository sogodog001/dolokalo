import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";

export async function POST(request:Request){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Connectez-vous pour envoyer une demande de réservation."},{status:401});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Demande invalide."},{status:400})}
 const input=body as {propertyId?:string;roomTypeId?:string;checkIn?:string;checkOut?:string;guests?:number;guestNote?:string};
 const {propertyId,roomTypeId,checkIn,checkOut,guests}=input;
 if(!propertyId||!roomTypeId||!checkIn||!checkOut||!Number.isInteger(guests)||!guests||guests<1||guests>30)return NextResponse.json({error:"Vérifiez les informations de votre séjour."},{status:400});
 if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(checkIn)||!/^\\d{4}-\\d{2}-\\d{2}$/.test(checkOut))return NextResponse.json({error:"Les dates choisies ne sont pas valides."},{status:400});
 const {data,error}=await supabase.rpc("create_booking_request",{p_property_id:propertyId,p_room_type_id:roomTypeId,p_check_in:checkIn,p_check_out:checkOut,p_guests:guests,p_guest_note:typeof input.guestNote==="string"?input.guestNote.trim().slice(0,1000):null});
 if(error){
  const known:Record<string,string>={AUTH_REQUIRED:"Connectez-vous pour continuer.",INVALID_DATES:"Les dates choisies ne sont pas valides.",STAY_TOO_LONG:"La durée maximale est de 60 nuits.",PAST_DATE:"La date d’arrivée doit être aujourd’hui ou ultérieure.",INVALID_GUESTS:"Le nombre de voyageurs est invalide.",PROPERTY_UNAVAILABLE:"Cet hébergement n’est plus disponible.",ROOM_UNAVAILABLE:"Cette chambre n’est plus disponible.",GUEST_LIMIT:"Cette chambre ne peut pas accueillir autant de voyageurs.",DATES_NOT_CONFIGURED:"Les disponibilités ne sont pas encore renseignées pour toute cette période.",NO_AVAILABILITY:"Cette chambre n’est plus disponible pour toute la période sélectionnée."};
  const code=Object.keys(known).find(key=>error.message.includes(key));
  return NextResponse.json({error:code?known[code]:"Votre demande n’a pas pu être enregistrée. Veuillez réessayer."},{status:code?409:400});
 }
 return NextResponse.json({ok:true,bookingId:data},{status:201});
}
