import {NextRequest} from 'next/server';
import {z} from 'zod';
import {requireAdmin} from '@/lib/auth';
import {db} from '@/lib/db';
import {fail,json,sameOrigin} from '@/lib/http';
import {upload} from '@/lib/storage';
import {invalidateConfigCache} from '@/lib/config-cache';

export const dynamic = 'force-dynamic';

export async function GET(){
  const a=await requireAdmin();
  if(!a)return fail('Unauthorized',401);
  const [p,e]=await Promise.all([
    db.paymentSettings.findUnique({where:{id:'current'}}),
    db.eventSettings.findUnique({where:{id:'current'}})
  ]);
  return json({
    payment: p || { id: 'current', upiId: '', payeeName: 'Geethanjali College of Engineering and Technology', qrImageKey: null, version: 1 },
    event: e || { id: 'current', registrationOpen: true, cricketLimit: null, footballLimit: null }
  });
}

export async function POST(req:NextRequest){
  if(!sameOrigin(req))return fail('Invalid origin',403);
  const a=await requireAdmin(['SUPER_ADMIN']);
  if(!a)return fail('Super admin only',403);
  const form=await req.formData();
  const d=z.object({
    upiId:z.string().trim().min(3).max(100).regex(/^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+$/),
    payeeName:z.string().trim().min(3).max(120),
    cricketLimit:z.union([z.literal(''),z.coerce.number().int().min(1).max(10000)]),
    footballLimit:z.union([z.literal(''),z.coerce.number().int().min(1).max(10000)]),
    registrationOpen:z.enum(['true','false'])
  }).safeParse(Object.fromEntries([...form.entries()].filter(([_,v])=>typeof v==='string')));
  if(!d.success)return fail(d.error.issues[0]?.message||'Invalid configuration');
  const file=form.get('qrFile');
  let qrImageKey:string|null=null;
  if(file instanceof File&&file.size>0){
    try{
      qrImageKey=await upload(file,'qr');
    }catch(err){
      return fail(err instanceof Error?err.message:'Invalid QR file',400);
    }
  }
  const {upiId,payeeName,cricketLimit,footballLimit,registrationOpen}=d.data;
  const current=await db.paymentSettings.findUnique({where:{id:'current'}});
  const clearQr=form.get('clearQr')==='true';
  const p=await db.paymentSettings.upsert({
    where:{id:'current'},
    create:{id:'current',upiId,payeeName,qrImageKey},
    update:{upiId,payeeName,qrImageKey:qrImageKey||(clearQr?null:current?.qrImageKey||null),version:{increment:1},updatedBy:a.id}
  });
  const e=await db.eventSettings.upsert({
    where:{id:'current'},
    create:{id:'current',cricketLimit:cricketLimit===''?null:cricketLimit,footballLimit:footballLimit===''?null:footballLimit,registrationOpen:registrationOpen==='true'},
    update:{cricketLimit:cricketLimit===''?null:cricketLimit,footballLimit:footballLimit===''?null:footballLimit,registrationOpen:registrationOpen==='true'}
  });
  await db.auditLog.create({data:{adminId:a.id,action:'UPDATE_PAYMENT_SETTINGS',details:{upiId,version:p.version,qrChanged:!!qrImageKey||clearQr}}});
  invalidateConfigCache();
  return json({payment:p,event:e});
}
