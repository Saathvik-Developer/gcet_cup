import { PDFDocument,StandardFonts,rgb } from 'pdf-lib';
import QRCode from 'qrcode';
import type { Booking } from '@prisma/client';
import { SPORTS,publicBase } from './constants';
export async function makePass(b:Booking){
 const pdf=await PDFDocument.create();const page=pdf.addPage([595,842]);const font=await pdf.embedFont(StandardFonts.Helvetica);const bold=await pdf.embedFont(StandardFonts.HelveticaBold);
 const navy=rgb(0.015,0.13,0.22),orange=rgb(1,0.36,0.09),muted=rgb(.37,.43,.49),white=rgb(1,1,1);
 page.drawRectangle({x:0,y:620,width:595,height:222,color:navy});
 page.drawRectangle({x:0,y:610,width:595,height:10,color:orange});
 page.drawText('GEETHANJALI COLLEGE OF ENGINEERING AND TECHNOLOGY',{x:35,y:800,size:12,font:bold,color:white});
 page.drawText('GCET CUP 2027',{x:35,y:735,size:41,font:bold,color:white});
 page.drawText('OFFICIAL TEAM ENTRY PASS',{x:35,y:690,size:16,font:bold,color:orange});
 page.drawText(`REFERENCE: ${b.reference}`,{x:35,y:651,size:12,font:bold,color:white});
 const qr=await QRCode.toDataURL(`${publicBase()}/entry?code=${encodeURIComponent(b.entryCode)}`,{margin:1,width:460,errorCorrectionLevel:'H'});
 const img=await pdf.embedPng(Buffer.from(qr.split(',')[1],'base64'));page.drawImage(img,{x:339,y:272,width:207,height:207});
 const fields:[string,string][]=[['SPORT',SPORTS[b.sport].name.toUpperCase()],['TEAM',b.teamName],['COLLEGE',b.collegeName],['TEAM LEADER',b.leaderName],['CAPTAIN',b.captainName],['MATCH DATES',SPORTS[b.sport].dates],['REGISTRATION PAID',`INR ${b.amount.toLocaleString('en-IN')}`],['PAYMENT REFERENCE',b.utr]];
 let y=560;for(const [key,value] of fields){page.drawText(key,{x:36,y,size:10,font:bold,color:muted});y-=22;let clean=value.replace(/[^\x20-\x7e]/g,'-');while(clean.length>42){page.drawText(clean.slice(0,42),{x:36,y,size:13,font:bold,color:navy});clean=clean.slice(42);y-=19;}page.drawText(clean,{x:36,y,size:13,font:bold,color:navy});y-=43;}
 page.drawRectangle({x:32,y:145,width:531,height:1,color:rgb(.85,.88,.9)});
 page.drawText('SCAN AT ENTRY  |  VALID FOR ONE TEAM CHECK-IN',{x:37,y:116,size:12,font:bold,color:navy});
 page.drawText('Issued only after manual payment verification by the GCET CUP organizing team.',{x:37,y:91,size:9,font,color:muted});
 page.drawText('This document is a registration acknowledgment / entry pass, not a GST tax invoice.',{x:37,y:73,size:9,font,color:muted});
 page.drawText('GCET CUP 2027  •  United in Sports',{x:37,y:37,size:11,font:bold,color:orange});
 return Buffer.from(await pdf.save());
}
