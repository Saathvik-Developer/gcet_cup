import {db} from '@/lib/db';import {getObject} from '@/lib/storage';import {fail} from '@/lib/http';
export const dynamic='force-dynamic';
export async function GET(){const p=await db.paymentSettings.findUnique({where:{id:'current'}});if(!p?.qrImageKey)return fail('QR not configured',404);const f=await getObject(p.qrImageKey);return new Response(new Uint8Array(f.bytes),{headers:{'Content-Type':f.contentType,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}
