import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";

function addDays(date:string,days:number){const d=new Date(date+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
export async function POST(request:Request){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Connectez-vous pour envoyer une demande de réservation."},{status:401});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Demande invalide."},{status:400})}
 const input=body as {propertyId?:string;roomTypeId?:string;checkIn?:string;checkOut?:string;guests?:number;guestNote?:string};
 const {propertyId,roomTypeId,checkIn,checkOut,guests}=input;
 if(!propertyId||!roomTypeId||!checkIn||!checkOut||!Number.isInteger(guests)||!guests||guests<1||guests>30)return NextResponse.json({error:"Vérifiez les informations de votre séjour."},{status:400});
 const start=new Date(checkIn+"T12:00:00Z");const end=new Date(checkOut+"T12:00:00Z");const today=new Date();today.setUTCHours(0,0,0,0);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(checkIn)||!/^\d{4}-\d{2}-\d{2}$/.test(checkOut)||Number.isNaN(start.getTime())||Number.isNaN(end.getTime())||start<today||end<=start||((end-start)/86400000)>60)return NextResponse.json({error:"Les dates choisies ne sont pas valides (séjour de 1 à 60 nuits)."}, {status:400});
 const [{data:property},{data:room}] = await Promise.all([
  supabase.from("accommodation_properties").select("id").eq("id",propertyId).eq("status","published").maybeSingle(),
  supabase.from("room_types").select("id,property_id,max_guests,base_price,currency,total_units").eq("id",roomTypeId).eq("is_active",true).maybeSingle()
 ]);
 if(!property||!room||room.property_id!==propertyId)return NextResponse.json({error:"Cet hébergement ou cette chambre n’est pas disponible."},{status:404});
 if(guests>room.max_guests)return NextResponse.json({error:"Cette chambre ne peut pas accueillir autant de voyageurs."},{status:400});
 const nights=(end-start)/86400000;const dates=Array.from({length:nights},(_,i)=>addDays(checkIn,i));
 const {data:availability,error:availabilityError}=await supabase.from("room_availability").select("stay_date,available_units,nightly_price,is_closed").eq("room_type_id",roomTypeId).in("stay_date",dates);
 if(availabilityError)return NextResponse.json({error:"Impossible de vérifier les disponibilités pour le moment."},{status:500});
 const byDate=new Map((availability??[]).map(row=>[row.stay_date,row]));
 if(dates.some(day=>!byDate.has(day)))return NextResponse.json({error:"Les disponibilités ne sont pas encore renseignées pour toutes ces dates. Choisissez d’autres dates ou contactez l’établissement."},{status:409});
 const {data:existing,error:bookingReadError}=await supabase.from("bookings").select("check_in,check_out").eq("room_type_id",roomTypeId).in("status",["pending","confirmed"]).lt("check_in",checkOut).gt("check_out",checkIn);
 if(bookingReadError)return NextResponse.json({error:"Impossible de vérifier les demandes en cours."},{status:500});
 let total=0;
 for(const day of dates){const row=byDate.get(day)!;if(row.is_closed||row.available_units<1)return NextResponse.json({error:"Cette chambre n’est pas disponible pour toute la période sélectionnée."},{status:409});const used=(existing??[]).filter(b=>b.check_in<=day&&b.check_out>day).length;if(used>=row.available_units)return NextResponse.json({error:"Le nombre de chambres disponibles vient d’être atteint pour ces dates."},{status:409});total+=Number(row.nightly_price??room.base_price);}
 const {error:insertError}=await supabase.from("bookings").insert({property_id:propertyId,room_type_id:roomTypeId,guest_user_id:user.id,check_in:checkIn,check_out:checkOut,guests,currency:room.currency,total_amount:total,status:"pending",guest_note:typeof input.guestNote==="string"?input.guestNote.trim().slice(0,1000)||null:null});
 if(insertError)return NextResponse.json({error:"Votre demande n’a pas pu être enregistrée. Veuillez réessayer."},{status:400});
 return NextResponse.json({ok:true},{status:201});
}
