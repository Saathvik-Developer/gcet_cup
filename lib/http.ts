import { NextRequest, NextResponse } from 'next/server';
import { db } from './db';
export function fail(error:string,status=400){return NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});}
export function json(data:unknown,status=200){return NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});}
export function sameOrigin(request:NextRequest){
  const origin=request.headers.get('origin');
  if(!origin)return false;
  try {return new URL(origin).host===request.headers.get('host') || origin===process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/,'');}catch{return false;}
}
export type RateLimitResult='allowed'|'limited'|'unavailable';
export async function rateLimit(key:string,max:number,windowMs:number):Promise<RateLimitResult>{
  const now=new Date();
  try{
    const value=await db.$transaction(async tx=>{
      const prev=await tx.rateLimit.findUnique({where:{key}});
      if(!prev || now.getTime()-prev.windowStart.getTime()>=windowMs)return tx.rateLimit.upsert({where:{key},create:{key,count:1,windowStart:now},update:{count:1,windowStart:now}});
      return tx.rateLimit.update({where:{key},data:{count:{increment:1}}});
    });
    return value.count<=max?'allowed':'limited';
  } catch {return 'unavailable';}
}
export function ipKey(request:NextRequest){return (request.headers.get('x-forwarded-for')?.split(',')[0]||'unknown').trim().slice(0,80);}
