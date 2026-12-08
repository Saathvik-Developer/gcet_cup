import { createHmac, randomBytes } from 'crypto';
import { readFile } from 'fs/promises';
import path from 'path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import QRCode from 'qrcode';
import { Prisma } from '@prisma/client';
import type { Booking, Receipt } from '@prisma/client';
import { db } from './db';
import { SPORTS, publicBase } from './constants';

function signingKey(){const key=process.env.SESSION_SECRET;if(!key||key.length<32)throw new Error('SESSION_SECRET must be 32+ characters');return key;}
function integrityHash(b:Booking,invoiceNumber:string,verificationCode:string){return createHmac('sha256',signingKey()).update([invoiceNumber,verificationCode,b.reference,b.utr,b.amount,b.teamName,b.leaderName,b.status].join('|')).digest('hex');}
function invoiceNumber(){return `GCET27-${new Date().toISOString().slice(0,10).replaceAll('-','')}-${randomBytes(4).toString('hex').toUpperCase()}`;}
function verificationCode(){return randomBytes(18).toString('hex');}
function amountInWords(amount:number){const ones=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];const tens=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];const underThousand=(n:number):string=>n<20?ones[n]:n<100?`${tens[Math.floor(n/10)]}${n%10?` ${ones[n%10]}`:''}`:`${ones[Math.floor(n/100)]} Hundred${n%100?` ${underThousand(n%100)}`:''}`;return `${amount>=1000?`${underThousand(Math.floor(amount/1000))} Thousand `:''}${underThousand(amount%100)} Rupees Only`.replace(/\s+/g,' ').trim();}

export async function ensureReceipt(b:Booking):Promise<Receipt>{const existing=await db.receipt.findUnique({where:{bookingId:b.id}});if(existing)return existing;const invoice=invoiceNumber(),code=verificationCode();try{return await db.receipt.create({data:{bookingId:b.id,invoiceNumber:invoice,verificationCode:code,integrityHash:integrityHash(b,invoice,code)}});}catch(error){if(error instanceof Prisma.PrismaClientKnownRequestError&&error.code==='P2002'){const concurrent=await db.receipt.findUnique({where:{bookingId:b.id}});if(concurrent)return concurrent;}throw error;}}

let cachedWatermark: Buffer | null = null;
async function getWatermark(): Promise<Buffer> {
  if (!cachedWatermark) {
    cachedWatermark = await readFile(path.join(process.cwd(), 'public', 'receipt-watermark.png'));
  }
  return cachedWatermark;
}

export async function makeReceipt(b:Booking,r:Receipt){
 const [pdf,watermarkBytes]=await Promise.all([PDFDocument.create(),getWatermark()]);
 const page=pdf.addPage([595.28,841.89]);const bold=await pdf.embedFont(StandardFonts.HelveticaBold);const regular=await pdf.embedFont(StandardFonts.Helvetica);const watermark=await pdf.embedPng(watermarkBytes);
 const navy=rgb(.02,.10,.31),orange=rgb(1,.39,.05),ink=rgb(.03,.11,.29),muted=rgb(.28,.34,.42),pale=rgb(.96,.97,.99);const clean=(value:string,max=48)=>{const safe=value.replace(/[^\x20-\x7e]/g,'-');return safe.length>max?`${safe.slice(0,max-3)}...`:safe;};const line=(x1:number,y:number,x2:number)=>page.drawLine({start:{x:x1,y},end:{x:x2,y},thickness:.55,color:rgb(.66,.70,.76)});const section=(title:string,top:number,bottom:number)=>{page.drawRectangle({x:28,y:bottom,width:539,height:top-bottom,color:pale,borderColor:rgb(.37,.45,.57),borderWidth:.8});page.drawRectangle({x:28,y:top-23,width:210,height:23,color:navy});page.drawRectangle({x:229,y:top-23,width:9,height:23,color:orange});page.drawText(title,{x:42,y:top-16,size:11,font:bold,color:rgb(1,1,1)});};const field=(label:string,value:string,x:number,y:number,width:number)=>{page.drawText(label,{x,y,size:7.1,font:bold,color:muted});const valueX=x+92;const available=width-96;const size=value.length>available/3.8?6.5:7.7;page.drawText(clean(value,Math.max(12,Math.floor(available/(size*.53)))),{x:valueX,y,size,font:regular,color:ink});line(valueX,y-3,x+width);};
 page.drawRectangle({x:0,y:756,width:595.28,height:85.89,color:navy});page.drawRectangle({x:0,y:750,width:595.28,height:6,color:orange});page.drawText('GEETHANJALI COLLEGE OF ENGINEERING AND TECHNOLOGY',{x:31,y:811,size:13,font:bold,color:rgb(1,1,1)});page.drawText('GCET CUP 2027 | REGISTRATION FEE RECEIPT',{x:31,y:781,size:18,font:bold,color:rgb(1,1,1)});page.drawText('Digitally verifiable official payment receipt',{x:31,y:762,size:8.5,font:regular,color:rgb(.88,.92,.96)});
 for(const x of [58,318])for(const y of [265,470])page.drawImage(watermark,{x,y,width:185,height:185,opacity:.035});
 section('01  Receipt & participant information',735,548);const issued=r.issuedAt.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});const sport=SPORTS[b.sport].name;field('Receipt / invoice no.',r.invoiceNumber,43,695,231);field('Registration ID',b.reference,311,695,231);field('Issue date',issued,43,670,231);field('Sport / category',sport,311,670,231);field('Team leader',b.leaderName,43,645,231);field('Contact number',b.leaderPhone,311,645,231);field('Team name',b.teamName,43,620,231);field('Email',b.leaderEmail,311,620,231);field('Participant college',b.collegeName,43,595,231);field('Number of players',String((b.players as string[]).length),311,595,231);
 section('02  Billing summary',530,430);page.drawRectangle({x:43,y:485,width:509,height:22,color:navy});for(const [label,x] of [['Description',52],['Qty',318],['Rate (INR)',378],['Total (INR)',468]] as [string,number][])page.drawText(label,{x,y:492,size:8,font:bold,color:rgb(1,1,1)});page.drawText('GCET Cup registration fee',{x:52,y:468,size:8,font:bold,color:ink});page.drawText('1',{x:320,y:468,size:8,font:regular,color:ink});page.drawText(b.amount.toLocaleString('en-IN'),{x:378,y:468,size:8,font:regular,color:ink});page.drawText(b.amount.toLocaleString('en-IN'),{x:468,y:468,size:8,font:regular,color:ink});page.drawText('Grand total (INR)',{x:365,y:447,size:9,font:bold,color:ink});page.drawRectangle({x:465,y:435,width:87,height:22,color:orange});page.drawText(b.amount.toLocaleString('en-IN'),{x:483,y:443,size:9,font:bold,color:rgb(1,1,1)});
 section('03  Payment details',420,314);field('Amount received',b.amount.toLocaleString('en-IN'),43,380,231);field('Transaction / UTR ID',b.utr,311,380,231);field('Amount in words',amountInWords(b.amount),43,355,231);field('Payment date',issued,311,355,231);field('Payment mode','UPI',43,330,231);field('Payment status','PAID - VERIFIED',311,330,231);
 section('04  Event details',296,208);field('Event name',`GCET CUP 2027 - ${sport}`,43,256,231);field('Match dates',SPORTS[b.sport].dates,311,256,231);field('Venue','Geethanjali College of Engineering and Technology',43,231,231);field('Reporting time','As instructed by organizers',311,231,231);
 section('05  Issued by',190,87);field('Authorized coordinator','GCET CUP Organizing Committee',43,150,300);field('Verification reference',r.integrityHash.slice(0,18).toUpperCase(),43,125,300); const verifyUrl=`${publicBase()}/api/receipt/${r.verificationCode}`;const qrData=await QRCode.toDataURL(verifyUrl,{margin:1,width:200,errorCorrectionLevel:'M'});const qr=await pdf.embedPng(Buffer.from(qrData.split(',')[1],'base64'));page.drawImage(qr,{x:453,y:103,width:72,height:72});page.drawText('SCAN TO VERIFY',{x:443,y:92,size:6.4,font:bold,color:navy});
 page.drawRectangle({x:28,y:54,width:539,height:20,color:rgb(.93,.95,.98)});page.drawText('SYSTEM-GENERATED RECEIPT - VERIFY THE QR CODE BEFORE ACCEPTING THIS DOCUMENT.',{x:94,y:61,size:7,font:bold,color:navy});page.drawText(`Invoice ${r.invoiceNumber} | Issued ${issued} | This document is tamper-evident, not a GST tax invoice.`,{x:31,y:33,size:6.8,font:regular,color:muted});page.drawText('Event support: sports@gcet.ac.in | GCET CUP 2027',{x:31,y:16,size:7,font:bold,color:navy});
 return Buffer.from(await pdf.save());
}
