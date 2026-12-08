import {db} from '@/lib/db';
import {fail,json} from '@/lib/http';
import {SPORTS} from '@/lib/constants';
import {getCachedConfig, setCachedConfig} from '@/lib/config-cache';
import QRCode from 'qrcode';

export const dynamic='force-dynamic';

export async function GET(){
  const cached = getCachedConfig();
  if (cached) {
    return json(cached);
  }

  try{
  const [payment,event]=await Promise.all([
    db.paymentSettings.findUnique({where:{id:'current'}}),
    db.eventSettings.findUnique({where:{id:'current'}})
  ]);
  const p=payment||{upiId:'',payeeName:'GCET CUP 2027',qrImageKey:null,version:1};
  const qrData=p.upiId? await QRCode.toDataURL(`upi://pay?pa=${encodeURIComponent(p.upiId)}&pn=${encodeURIComponent(p.payeeName)}&cu=INR`,{width:400,margin:1}):null;
  const result = {
    sports:SPORTS,
    payment:{
      upiId:p.upiId,
      payeeName:p.payeeName,
      version:p.version,
      qrUrl:p.qrImageKey?'/api/public/payment-qr':qrData
    },
    event:{
      registrationOpen:event?.registrationOpen??true,
      cricketLimit:event?.cricketLimit??null,
      footballLimit:event?.footballLimit??null
    }
  };

  setCachedConfig(result);
  return json(result);
  }catch{
    return fail('Registration service is temporarily unavailable. Please try again later.',503);
  }
}
