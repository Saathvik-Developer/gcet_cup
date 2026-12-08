import {NextRequest} from 'next/server';import {Prisma} from '@prisma/client';import {randomBytes} from 'crypto';import {z} from 'zod';
import {db} from '@/lib/db';import {SPORTS} from '@/lib/constants';import {fail,json,sameOrigin,rateLimit,ipKey} from '@/lib/http';import {upload} from '@/lib/storage';import {sendRegistration} from '@/lib/mail';
export const runtime='nodejs';
const schema=z.object({sport:z.enum(['CRICKET','FOOTBALL']),leaderName:z.string().trim().min(2).max(100),leaderEmail:z.email().max(190),leaderPhone:z.string().regex(/^\+?[0-9\s-]{10,16}$/),teamName:z.string().trim().min(2).max(100),collegeName:z.string().trim().min(3).max(180),collegeLocation:z.string().trim().min(2).max(150),captainName:z.string().trim().min(2).max(100),players:z.array(z.string().trim().min(2).max(100)).min(11).max(15),utr:z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{8,35}$/),paymentVersion:z.coerce.number().int().positive(),agree:z.literal(true)});
export async function POST(req:NextRequest){
 if(!sameOrigin(req))return fail('Invalid request origin',403);
 const limitResult=await rateLimit(`register:${ipKey(req)}`,10,60*60*1000);if(limitResult==='unavailable')return fail('Registration service is temporarily unavailable. Please try again later.',503);if(limitResult==='limited')return fail('Too many attempts; try again later',429);
 try{
  const form=await req.formData();const parsed=schema.safeParse({sport:form.get('sport'),leaderName:form.get('leaderName'),leaderEmail:form.get('leaderEmail'),leaderPhone:form.get('leaderPhone'),teamName:form.get('teamName'),collegeName:form.get('collegeName'),collegeLocation:form.get('collegeLocation'),captainName:form.get('captainName'),players:JSON.parse(String(form.get('players')||'[]')),utr:form.get('utr'),paymentVersion:form.get('paymentVersion'),agree:form.get('agree')==='true'});
  if(!parsed.success)return fail(parsed.error.issues[0]?.message||'Invalid registration');const d=parsed.data;
  if(!d.players.some(p=>p.toLowerCase()===d.captainName.toLowerCase()))return fail('Captain must be included in player list');
  if(new Set(d.players.map(p=>p.toLowerCase())).size!==d.players.length)return fail('Duplicate player names not allowed');
  const payFile=form.get('paymentProof'),collegeFile=form.get('collegeProof');if(!(payFile instanceof File)||!(collegeFile instanceof File))return fail('Payment screenshot and college ID proof are required');
  const [payment,event]=await Promise.all([db.paymentSettings.findUnique({where:{id:'current'}}),db.eventSettings.findUnique({where:{id:'current'}})]);
  if(!payment?.upiId)return fail('Payments are not yet configured. Please contact the organizers',503);
  if(payment.version!==d.paymentVersion)return fail('Payment QR has changed. Reload and pay using current instructions before submitting',409);
  if(!event?.registrationOpen)return fail('Registration is closed');
  if(Date.now()>new Date(SPORTS[d.sport].deadline).getTime())return fail('Registration deadline has passed');
  const count=await db.booking.count({where:{sport:d.sport,status:{not:'REJECTED'}}});const limit=d.sport==='CRICKET'?event.cricketLimit:event.footballLimit;
  if(limit!=null&&count>=limit)return fail('Registration is full for this sport');
  if(await db.booking.findUnique({where:{utr:d.utr}}))return fail('This UTR has already been submitted');
  const collegeProofKey=await upload(collegeFile,'college');const paymentProofKey=await upload(payFile,'payment');
  const b=await db.booking.create({data:{reference:`GCET27-${d.sport==='CRICKET'?'CR':'FB'}-${randomBytes(5).toString('hex').toUpperCase()}`,accessToken:randomBytes(24).toString('hex'),entryCode:randomBytes(24).toString('hex'),sport:d.sport,leaderName:d.leaderName,leaderEmail:d.leaderEmail.toLowerCase(),leaderPhone:d.leaderPhone,teamName:d.teamName,collegeName:d.collegeName,collegeLocation:d.collegeLocation,captainName:d.captainName,players:d.players,utr:d.utr,amount:SPORTS[d.sport].fee,paymentUpiId:payment.upiId,paymentPayee:payment.payeeName,paymentConfigVersion:payment.version,collegeProofKey,paymentProofKey}});
  let emailNotice='Registration received. Confirmation email sent.';try{await sendRegistration(b);}catch(err){emailNotice='Registration saved, but confirmation email could not be sent. Save your status link.';console.error('Registration email failed',b.reference,err);}
  return json({reference:b.reference,token:b.accessToken,status:'PENDING',message:emailNotice},201);
 }catch(err){console.error('Register error',err);if(err instanceof Prisma.PrismaClientKnownRequestError&&err.code==='P2002')return fail('Duplicate UTR or registration; contact organizer if needed',409);return fail(err instanceof Error&&err.message.includes('file')?err.message:'Registration service is temporarily unavailable. Please try again later.',503);}
}
